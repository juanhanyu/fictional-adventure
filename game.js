/* =========================================================
   转生千金～到了异世界就要悠闲地生活
   时间轴 + 体力 + 自由探索 + 勇者之赐 + 立绘差分
   ========================================================= */
'use strict';

const SAVE_KEY = 'ojousama_save_v1';
const CODEX_KEY = 'ojousama_codex_v1';
const MUTE_KEY = 'ojousama_muted';
const MUSIC_VOL_KEY = 'ojousama_music_vol';
const SFX_VOL_KEY = 'ojousama_sfx_vol';
const BGM_MUTE_KEY = 'ojousama_bgm_muted';
const SETTINGS_KEY = 'ojousama_settings_v1';
const VN_PREFS_KEY = 'ojousama_vn_prefs_v1';
const TIERS = ['无','初级','中级','高级','圣级','王级','帝级','神级'];
const TODS = ['清晨','上午','下午','傍晚','夜晚'];
const TOD_ICON = ['🌅','☀️','🌤','🌇','🌙'];
const MONTH_DAYS = [0,31,28,31,30,31,30,31,31,30,31,30,31];
const SEASONS = ['春','夏','秋','冬'];
const SEASON_ICON = ['🌸','☀️','🍂','❄️'];
const SEASON_MONTH = {0:3, 1:6, 2:9, 3:12}; // 季度首月: 春3月 夏6月 秋9月 冬12月
const SYLVIA_BIRTH_MONTH = 2;
const SYLVIA_BIRTH_DAY = 17;
function seasonOf(month){
  if(month>=3 && month<=5) return 0;
  if(month>=6 && month<=8) return 1;
  if(month>=9 && month<=11) return 2;
  return 3;
}
function seasonName(s){ return SEASONS[s] || ''; }


// ========== AUDIO ==========
function getStorageAdapter(){
  return (typeof window !== 'undefined' && window.StorageAdapter && typeof window.StorageAdapter === 'object')
    ? window.StorageAdapter
    : null;
}
const _initAudioSettings = (()=>{
  const sa = getStorageAdapter();
  if(!sa) return null;
  try {
    if(typeof sa.migrateLegacyAudioSettingsOnce === 'function'){
      sa.migrateLegacyAudioSettingsOnce();
    }
    if(typeof sa.getSettings === 'function'){
      return sa.getSettings();
    }
  } catch(e){}
  return null;
})();
let ACTX = null;
let muted = (()=>{
  if(_initAudioSettings && typeof _initAudioSettings.muted === 'boolean') return _initAudioSettings.muted;
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch(e){ return false; }
})();
let bgmMuted = (()=>{
  if(_initAudioSettings && typeof _initAudioSettings.bgmMuted === 'boolean') return _initAudioSettings.bgmMuted;
  try { return localStorage.getItem(BGM_MUTE_KEY) === '1'; } catch(e){ return false; }
})();
if(muted || bgmMuted){ muted = true; bgmMuted = true; }
let sfxVolume = (()=>{
  if(_initAudioSettings && Number.isFinite(Number(_initAudioSettings.sfx))){
    return Math.max(0, Math.min(1, Number(_initAudioSettings.sfx)));
  }
  try { const v = parseFloat(localStorage.getItem(SFX_VOL_KEY)); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.65; } catch(e){ return 0.65; }
})();
let _inSfxSync = false;
let _inBgmSync = false;
let _inStorageSettingsSync = false;

function patchStorageSettingsSafe(partial){
  const sa = getStorageAdapter();
  if(!sa || typeof sa.patchSettings !== 'function') return false;
  const prevSync = _inStorageSettingsSync;
  _inStorageSettingsSync = true;
  try {
    sa.patchSettings(partial);
    return true;
  } catch(e){
    return false;
  } finally {
    _inStorageSettingsSync = prevSync;
  }
}

function sfxSetVolume(v, opts){
  opts = opts || {};
  const n = Number(v);
  if(!Number.isFinite(n)) return sfxVolume;
  sfxVolume = Math.max(0, Math.min(1, n));
  const sa = getStorageAdapter();
  if(sa && typeof sa.patchSettings === 'function'){
    if(opts.syncSettings !== false && !opts.fromSettingsEvent){
      patchStorageSettingsSafe({ sfx: sfxVolume });
    }
  } else {
    try { localStorage.setItem(SFX_VOL_KEY, String(sfxVolume)); } catch(e){}
    if(opts.syncSettings !== false){
      try {
        const cur = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
        if(cur && typeof cur === 'object'){
          cur.sfx = sfxVolume;
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(cur));
        }
      } catch(e){}
    }
    if(opts.syncVnPrefs !== false){
      try {
        const raw = JSON.parse(localStorage.getItem(VN_PREFS_KEY) || '{}');
        if(raw && typeof raw === 'object'){
          raw.sfxVol = sfxVolume;
          localStorage.setItem(VN_PREFS_KEY, JSON.stringify(raw));
        }
      } catch(e){}
    }
  }
  try {
    const pct = Math.round(sfxVolume * 100);
    const sl = typeof document !== 'undefined' ? document.getElementById('set-sfx') : null;
    if(sl && Number(sl.value) !== pct) sl.value = String(pct);
    const vl = typeof document !== 'undefined' ? document.getElementById('set-sfx-val') : null;
    if(vl) vl.textContent = pct + '%';
  } catch(e){}
  if(!_inSfxSync){
    _inSfxSync = true;
    try {
      if(opts.notifySfx !== false && typeof window !== 'undefined' && window.CrystalSFX && typeof window.CrystalSFX.setVolume === 'function'){
        window.CrystalSFX.setVolume(sfxVolume);
      }
      if(opts.notifyVnUx !== false && typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.syncExternalAudioPrefs === 'function'){
        window.VNUx.syncExternalAudioPrefs({ sfxVol: sfxVolume });
      }
    } catch(e){}
    finally { _inSfxSync = false; }
  }
  return sfxVolume;
}
function ensureAudio(){ if(!ACTX) try{ ACTX = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
function sfx(type, opts){
  if(muted || bgmMuted || sfxVolume <= 0.001) return;
  if(typeof window !== 'undefined' && window.CrystalSFX && typeof window.CrystalSFX.play === 'function'){
    try {
      window.CrystalSFX.play(type, opts);
      return;
    } catch(e){}
  }
  ensureAudio(); if(!ACTX) return;
  try {
    if(ACTX.state === 'suspended' && ACTX.resume){
      const rp = ACTX.resume();
      if(rp && rp.catch) rp.catch(()=>{});
    }
    const t = ACTX.currentTime;
    const vol = Math.max(0.005, 0.085 * sfxVolume);
    const playTone = (freq, dur, wave, delay=0, gainMul=1, slideTo=null)=>{
      try {
        const o = ACTX.createOscillator(), g = ACTX.createGain();
        o.connect(g); g.connect(ACTX.destination);
        const st = t + delay;
        const peak = Math.max(0.002, vol * gainMul);
        const atk = Math.min(0.008, dur * 0.25);
        o.type = wave || 'sine';
        o.frequency.setValueAtTime(freq, st);
        if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, st + dur);
        g.gain.setValueAtTime(0.0008, st);
        if(typeof g.gain.linearRampToValueAtTime === 'function'){
          g.gain.linearRampToValueAtTime(peak, st + atk);
        } else {
          g.gain.setValueAtTime(peak, st);
        }
        g.gain.exponentialRampToValueAtTime(0.0008, st + dur);
        o.start(st); o.stop(st + dur + 0.015);
      } catch(e){}
    };
    if(type === 'parry'){
      playTone(1320, 0.11, 'triangle', 0, 1.0, 1760);
      playTone(1980, 0.16, 'sine', 0.03, 0.75, 2240);
      return;
    }
    if(type === 'shatter' || type === 'ice_shatter'){
      playTone(1580, 0.08, 'triangle', 0, 0.95, 920);
      playTone(2120, 0.12, 'sine', 0.04, 0.7, 1280);
      playTone(840, 0.18, 'sawtooth', 0.06, 0.45, 320);
      return;
    }
    if(type === 'phase2'){
      playTone(150, 0.42, 'sawtooth', 0, 0.9, 82);
      playTone(440, 0.36, 'triangle', 0.08, 0.7, 660);
      playTone(880, 0.4, 'sine', 0.16, 0.55, 1174);
      return;
    }
    if(type === 'grade_s' || type === 'egg' || type === 'season_report'){
      playTone(659.25, 0.18, 'triangle', 0, 0.85);
      playTone(880, 0.2, 'triangle', 0.08, 0.85);
      playTone(1318.5, 0.34, 'sine', 0.16, 0.9);
      return;
    }
    if(type === 'ice_click'){
      playTone(1180, 0.06, 'sine', 0, 0.75, 1480);
      return;
    }
    const map = {
      click:[920,.05,'triangle',1120], ok:[587,.14,'sine',784], level:[659,.24,'triangle',987],
      bad:[190,.22,'sawtooth',125], magic:[880,.18,'sine',1320], ice_cast:[880,.18,'sine',1320],
      open:[460,.11,'triangle',620], modal_open:[520,.12,'sine',740], modal_close:[620,.09,'sine',440],
      tab_switch:[980,.045,'sine',1140], glass_tap:[980,.045,'sine',1140], ui_tick:[1060,.04,'sine',1280],
      stat_gain:[740,.15,'sine',1108], buff:[660,.16,'sine',987], shield_up:[587,.16,'triangle',880],
      shield_block:[420,.11,'triangle',260], sword_slash:[520,.09,'sawtooth',180], water_surge:[540,.15,'sine',820],
      eclipse_cast:[340,.22,'triangle',680], combat_crit:[1240,.14,'triangle',1760], blade_clash:[1420,.09,'triangle',840],
      break_chime:[1040,.2,'sine',1560], one_more:[880,.18,'triangle',1320], footstep:[220,.05,'triangle',120],
      title_click:[1174,.12,'triangle',1760], title_start:[587,.28,'triangle',1174],
      wax_seal:[620,.16,'triangle',880], letter_fold:[540,.11,'triangle',420],
      page:[660,.05,'triangle',520], heart:[740,.2,'sine',980], gift_loved:[740,.2,'sine',980],
      card_hover:[1040,.035,'sine',1180]
    };
    const [f,d,w,sl] = map[type] || map.click;
    playTone(f, d, w, 0, 0.85, sl);
  } catch(e){}
}

// ========== BGM (背景音乐) ==========
// 情境 → 音乐文件（放在 Music/，相对路径 file:// 也能播）。缺文件则静默降级。
const BGM_BASE = 'Music/';
const TITLE_BGM_KEY = 'title_overture';
const TITLE_BGM_TITLE = '雪晶序曲';
// 双层命名映射：磁盘英文功能名（开发者/总管直读） ↔ 游戏内中文文艺曲名（玩家展示）
const BGM_FILES = {
  title_overture:'Music/Title - Main Theme.mp3',          // 雪晶序曲 · 主界面奇幻开篇
  sacred1:'Music/Sacred 1.mp3',                           // 贵族纹章 I · 大礼堂/勇者之赐/仪典
  sacred2:'Music/Sacred 2.mp3',                           // 冰晶宫殿 II · 礼拜堂/觉醒/七座山
  battle1:'Music/Battle & Tension 1.mp3',                 // 锋刃交错 I · 魔兽遭遇/血案死斗/突围战
  battle2:'Music/Battle & Tension 2.mp3',                 // 霜原决意 II · 强敌二阶段/宿命死斗
  boss_windgod:'Music/Battle - Wind God Trial.mp3',       // 风神试剑 · 列强试炼/风神一阶段专属
  boss_finale:'Music/Battle - Dragon Finale.mp3',         // 破冰终章 · 风神二阶段/终章斩龙史诗
  victory1:'Music/Battle - Victory March.mp3',            // 凯旋乐章 · 战斗胜利结算与演武凯旋
  duel1:'Music/Battle - Sparring Duel.mp3',               // 学院剑舞 I · 姐妹切磋/学院比试战
  duel2:'Music/Battle - Arena Lobby.mp3',                 // 演武晴锋 II · 演武大厅/贵族试手
  cheerful1:'Music/Cheerful 1.mp3',                       // 阳光集市 I · 集市小镇/花园/海滨
  cheerful2:'Music/Cheerful 2.mp3',                       // 庭院嬉游 II · 三姐妹午后/澄岚公会
  emotional1:'Music/Emotional 1.mp3',                     // 霜月挽歌 · 离巢告别/冰融/双轨终幕
  academy1:'Music/Magical Academy 1.mp3',                 // 阿斯拉钟塔 I · 魔法学院/教室/图书馆
  academy2:'Music/Magical Academy 2.mp3',                 // 星穹书库 II · 学院走廊/课间日常
  sad1:'Music/Melancholic & Sad 1.mp3',                   // 寒夜哀歌 · 政变火夜/悲剧哀悼
  relax1:'Music/Peaceful & Relaxing 1.mp3',               // 雪夜壁炉 I · 宿舍夜谈/篝火休憩
  relax2:'Music/Peaceful & Relaxing 2.mp3',               // 霜月静思 II · 雪夜露台/星祭/花坊
  peaceful1:'Music/Peaceful 1.mp3',                       // 晨光圆舞 I · 第一章/宅邸清晨日常
  peaceful2:'Music/Peaceful 2.mp3',                       // 公爵午后 II · 宅邸午后/霁馆烟火
  comedy_fast:'Music/Comical_fast-speed.mp3',             // 追风闹剧 · 高速搞笑/追逐彩蛋
  comedy_medium:'Music/Comical_medium-speed.mp3',         // 微服谐趣 · 微服私访/轻快诙谐
  romantic:'Music/Romantic.mp3',                          // 炉火余韵 · 海与贝壳/黄昏谈心/求婚
  northern_frontier:'Music/Travel - Northern Frontier.mp3', // 北境远行 · 北风堡/赫兰雪原/冻土孤旅
  starry_flight:'Music/Story - Starry Flight.mp3',        // 星河乘风 · 萤尾羊星河/乘风飞翔高潮
  suspense1:'Music/Suspense - Investigation.mp3',         // 冰晶复调 · 血案推理/寒夜推演盘
  upset:'Music/Upset.mp3',                                // 上锁书房 · 暗潮对峙/地下酒窖/冰封峡谷
};
// 每曲响度无损平衡表（目标听感约 -14.5 LUFS，仅作用于输出增益，不改写用户 bgmVolume）
const BGM_TRACK_GAIN = {
  title_overture: 0.98,
  sacred1: 1.0,
  sacred2: 1.0,
  relax1: 1.0,
  relax2: 0.88,
  emotional1: 1.0,
  romantic: 1.0,
  northern_frontier: 0.90,
  starry_flight: 0.92,
  sad1: 0.94,
  suspense1: 0.98,
  upset: 1.0,
  academy1: 0.72,
  academy2: 0.72,
  peaceful1: 1.0,
  peaceful2: 1.0,
  cheerful1: 0.96,
  cheerful2: 1.0,
  comedy_medium: 0.98,
  comedy_fast: 0.98,
  duel1: 0.98,
  duel2: 0.98,
  battle1: 0.58,
  battle2: 1.0,
  boss_windgod: 1.0,
  boss_finale: 0.95,
  victory1: 1.0,
};
let bgmDeckA = null;      // Deck A：固定保留 #bgm-audio
let bgmDeckB = null;      // Deck B：按需动态创建隐藏 <audio id="bgm-audio-deck-b" preload="auto" loop>
let bgmEl = null;         // 当前活跃 Audio Deck（A 或 B）
let bgmOutEl = null;      // 当前交叉淡出中的旧 Deck
let _bgmCrossfadeRaf = 0; // 当前等功率交叉淡化 rAF 句柄
let _bgmCrossfadeSeq = 0; // 交叉淡化操作序号
let bgmKey = null;        // 当前播放的曲目 key
let bgmUnlocked = false;  // 用户手势后已解锁
let bgmCurType = null;    // 当前播放的情境类型
let sceneBgmType = null;  // 当前场景显式配置的 bgm 类型（贯穿整个场景，剧情中不被切走）
let bgmGroupIdx = {};     // 类型 -> 上次使用的曲目索引（轮换用）
let bgmLoc = null;        // 当前 bgm 所属地点（用于判断是否真的切换了地点）
let bgmPendingPlay = false; // 自动播放被浏览器策略挂起，等待首次手势解锁即刻起播
let bgmPlaybackStarted = false; // 媒体确认已经起播
let bgmUserPausedTitle = false; // 用户在标题曲库试听中主动暂停标题音乐
let _bgmSeq = 0;          // 单调递增操作序号，彻底杜绝旧淡出回调反向打断/压零新曲
let bgmOverlayStack = []; // 瞬态全屏氛围界面栈（arena / deduction / ending）
let bgmVolume = (()=>{
  if(_initAudioSettings && Number.isFinite(Number(_initAudioSettings.bgm))){
    return Math.max(0, Math.min(1, Number(_initAudioSettings.bgm)));
  }
  try { const v=parseFloat(localStorage.getItem(MUSIC_VOL_KEY)); return Number.isFinite(v)?Math.max(0,Math.min(1,v)):0.5; } catch(e){ return 0.5; }
})();
let bgmDuckGain = 1.0;

function bgmEffectiveVolume(key){
  if(bgmMuted || muted) return 0;
  const k = key || bgmKey;
  const trackGain = (k && Object.prototype.hasOwnProperty.call(BGM_TRACK_GAIN, k)) ? BGM_TRACK_GAIN[k] : 1.0;
  return Math.max(0, Math.min(1, bgmVolume * bgmDuckGain * trackGain));
}
function bgmSetDuck(ratio, ms){
  const n = Number(ratio);
  bgmDuckGain = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1.0;
  const el = bgmEl;
  if(!el || !bgmKey) return bgmDuckGain;
  if(_bgmCrossfadeRaf) return bgmDuckGain;
  const target = bgmEffectiveVolume();
  const dur = ms != null ? Math.max(0, Number(ms) || 0) : 180;
  bgmFadeTo(el, target, dur);
  return bgmDuckGain;
}

function isJsdomEnv(){
  try { return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || ''); }
  catch(e){ return false; }
}
function bgmIsTitleScreenVisible(){
  try {
    if(typeof document === 'undefined') return false;
    const ts = document.getElementById('title-screen');
    return !!(ts && !ts.classList.contains('hidden') && (!ts.style || ts.style.display !== 'none'));
  } catch(e){ return false; }
}
function notifyBgmStateChange(){
  syncMuteBtn();
  try {
    if(typeof window !== 'undefined' && window.TitleDirector && typeof window.TitleDirector.syncAudioButton === 'function'){
      window.TitleDirector.syncAudioButton(false);
    }
  } catch(e){}
}

// 同类型分组（策略 B：同情境在多首间轮换）
const BGM_GROUPS = {
  title:    ['title_overture'],
  battle:   ['battle1','battle2'],
  wind_god: ['boss_windgod'],
  finale_boss:['boss_finale'],
  victory:  ['victory1'],
  duel:     ['duel1','duel2'],
  cheerful: ['cheerful1','cheerful2'],
  cheerful_market: ['cheerful1'],
  cheerful_noble:  ['cheerful2'],
  academy:  ['academy1','academy2'],
  peaceful: ['peaceful1','peaceful2'],
  relax:    ['relax1','relax2'],
  sacred:   ['sacred1','sacred2'],
  sad:      ['sad1'],
  emotional:['emotional1'],
  journey:  ['northern_frontier'],
  flight:   ['starry_flight'],
  comedy_fast:['comedy_fast'],
  comedy_medium:['comedy_medium'],
  romantic:['romantic'],
  suspense:['suspense1'],
  upset:['upset'],
};

function bgmCanUseRaf(){
  return !isJsdomEnv() && typeof requestAnimationFrame === 'function';
}
function bgmCanDualDeck(){
  return !isJsdomEnv()
    && typeof document !== 'undefined'
    && typeof document.createElement === 'function'
    && typeof requestAnimationFrame === 'function';
}
function bgmNow(){
  return (typeof performance !== 'undefined' && typeof performance.now === 'function')
    ? performance.now()
    : Date.now();
}
function bgmFileExists(key){
  if(!window || !window.fetch) return true; // 无法探测时乐观返回，Audio error 兜底
  return true; // 由 Audio onerror 兜底，避免每次 fetch
}
function bgmCancelFade(el){
  if(!el) return;
  if(el._fadeIv){
    try { clearInterval(el._fadeIv); } catch(e){}
    el._fadeIv = null;
  }
  if(el._fadeRaf){
    try { if(typeof cancelAnimationFrame === 'function') cancelAnimationFrame(el._fadeRaf); } catch(e){}
    el._fadeRaf = null;
  }
}
function bgmCancelCrossfade(stopOutgoing){
  _bgmCrossfadeSeq++;
  if(_bgmCrossfadeRaf){
    try { if(typeof cancelAnimationFrame === 'function') cancelAnimationFrame(_bgmCrossfadeRaf); } catch(e){}
    _bgmCrossfadeRaf = 0;
  }
  if(stopOutgoing && bgmOutEl){
    const out = bgmOutEl;
    bgmOutEl = null;
    bgmCancelFade(out);
    try { out.volume = 0; out.pause(); } catch(e){}
  }
}
function bgmFadeTo(el, target, ms, done, curve){
  if(!el || typeof el.volume !== 'number'){ if(done) done(); return; }
  bgmCancelFade(el);
  const dst = Math.max(0, Math.min(1, Number(target) || 0));
  const dur = Math.max(0, Number(ms) || 0);
  if(dur <= 0){
    try { el.volume = dst; } catch(e){}
    if(done) done();
    return;
  }
  const startVol = Number.isFinite(el.volume) ? el.volume : 0;
  const evalVol = (p)=>{
    if(p >= 1) return dst;
    if(curve === 'cos-out'){
      return Math.max(0, Math.min(1, dst + (startVol - dst) * Math.cos(p * Math.PI * 0.5)));
    }
    if(curve === 'sin-in'){
      return Math.max(0, Math.min(1, startVol + (dst - startVol) * Math.sin(p * Math.PI * 0.5)));
    }
    return Math.max(0, Math.min(1, startVol + (dst - startVol) * p));
  };
  if(bgmCanUseRaf()){
    const t0 = bgmNow();
    const step = ()=>{
      const p = Math.min(1, Math.max(0, (bgmNow() - t0) / dur));
      try { el.volume = evalVol(p); } catch(e){}
      if(p >= 1){
        el._fadeRaf = null;
        if(done) done();
        return;
      }
      el._fadeRaf = requestAnimationFrame(step);
    };
    el._fadeRaf = requestAnimationFrame(step);
    return;
  }
  const t0 = Date.now();
  const stepMs = dur <= 120 ? 20 : 40;
  el._fadeIv = setInterval(()=>{
    const p = Math.min(1, Math.max(0, (Date.now() - t0) / dur));
    try { el.volume = evalVol(p); } catch(e){}
    if(p >= 1){
      bgmCancelFade(el);
      if(done) done();
    }
  }, stepMs);
}
function bgmRunCrossfade(outEl, outKey, inEl, inKey, fadeOutMs, fadeInMs, seq){
  bgmCancelCrossfade(false);
  const xfSeq = ++_bgmCrossfadeSeq;
  const t0 = bgmNow();
  const outDur = Math.max(0, Number(fadeOutMs) || 0);
  const inDur = Math.max(0, Number(fadeInMs) || 0);
  const outMaxBase = bgmEffectiveVolume(outKey);
  const outStartVol = (outEl && Number.isFinite(outEl.volume))
    ? Math.min(outEl.volume, outMaxBase)
    : outMaxBase;
  const outRatio = outMaxBase > 0.0001 ? Math.min(1, outStartVol / outMaxBase) : 0;
  bgmOutEl = outEl || null;
  let outFinished = !outEl || outDur <= 0;
  if(outEl && outDur <= 0){
    bgmOutEl = null;
    bgmCancelFade(outEl);
    try { outEl.volume = 0; outEl.pause(); } catch(e){}
  }
  let inFinished = !inEl || inDur <= 0;
  if(inEl && inDur <= 0){
    bgmCancelFade(inEl);
    try { inEl.volume = bgmEffectiveVolume(inKey); } catch(e){}
  }
  if(outFinished && inFinished) return;
  const step = ()=>{
    if(_bgmSeq !== seq || _bgmCrossfadeSeq !== xfSeq){
      _bgmCrossfadeRaf = 0;
      return;
    }
    const elapsed = Math.max(0, bgmNow() - t0);
    if(!outFinished && outEl){
      const tOut = Math.min(1, elapsed / outDur);
      const curOutMax = bgmEffectiveVolume(outKey) * outRatio;
      const nextOutVol = tOut >= 1 ? 0 : Math.max(0, Math.min(1, curOutMax * Math.cos(tOut * Math.PI * 0.5)));
      try { outEl.volume = nextOutVol; } catch(e){}
      if(tOut >= 1){
        outFinished = true;
        try { outEl.volume = 0; outEl.pause(); } catch(e){}
        if(bgmOutEl === outEl) bgmOutEl = null;
      }
    }
    if(!inFinished && inEl){
      const tIn = Math.min(1, elapsed / inDur);
      const targetIn = bgmEffectiveVolume(inKey);
      const nextInVol = tIn >= 1 ? targetIn : Math.max(0, Math.min(1, targetIn * Math.sin(tIn * Math.PI * 0.5)));
      try { inEl.volume = nextInVol; } catch(e){}
      if(tIn >= 1){
        inFinished = true;
      }
    }
    if(outFinished && inFinished){
      _bgmCrossfadeRaf = 0;
      return;
    }
    _bgmCrossfadeRaf = requestAnimationFrame(step);
  };
  _bgmCrossfadeRaf = requestAnimationFrame(step);
}
function bgmResolveTypeForKey(key){
  if(!key) return null;
  for(const type of Object.keys(BGM_GROUPS)){
    const group = BGM_GROUPS[type];
    if(Array.isArray(group) && group.includes(key)) return type;
  }
  return null;
}
function bgmStopOtherDecks(keepEl){
  const decks = [bgmDeckA, bgmDeckB, bgmOutEl];
  for(const d of decks){
    if(d && d !== keepEl){
      bgmCancelFade(d);
      try { d.volume = 0; d.pause(); } catch(e){}
    }
  }
  if(bgmOutEl && bgmOutEl !== keepEl) bgmOutEl = null;
}
function bgmStop(fade=true, opts){
  opts = opts || {};
  const preserveContext = !!opts.preserveContext;
  const fadeOutMs = (typeof opts.fadeOutMs === 'number' && Number.isFinite(opts.fadeOutMs))
    ? Math.max(0, opts.fadeOutMs)
    : 500;
  const seq = ++_bgmSeq;
  bgmCancelCrossfade(true);
  const el = bgmEl || (typeof document !== 'undefined' ? document.getElementById('bgm-audio') : null);
  const prevKey = bgmKey;
  bgmEl = null; bgmKey = null; bgmCurType = null;
  bgmPendingPlay = false;
  if(!preserveContext){
    sceneBgmType = null; bgmLoc = null; bgmOverlayStack = [];
  }
  bgmStopOtherDecks(el);
  if(!el){ notifyBgmStateChange(); return; }
  const kill = ()=>{
    if(_bgmSeq !== seq && bgmKey) return;
    bgmCancelFade(el);
    try{ el.pause(); }catch(e){}
    notifyBgmStateChange();
  };
  if(fade && fadeOutMs > 0 && !el.paused && el.volume > 0.005){
    bgmCancelFade(el);
    try{ el.volume = Math.min(el.volume, bgmEffectiveVolume(prevKey)); }catch(e){}
    bgmFadeTo(el, 0, fadeOutMs, kill, 'cos-out');
  } else {
    kill();
  }
}
function bgmBindDeckEvents(el){
  if(!el || el._bgmEventsBound) return;
  el._bgmEventsBound = true;
  const stopped = ()=>{
    if(el !== bgmEl) return;
    bgmPlaybackStarted = false;
    notifyBgmStateChange();
  };
  el.onerror = stopped;
  if(typeof el.addEventListener === 'function'){
    el.addEventListener('playing', ()=>{
      if(el !== bgmEl) return;
      bgmPlaybackStarted = !el.paused && el.readyState >= 3;
      if(bgmPlaybackStarted) bgmPendingPlay = false;
      notifyBgmStateChange();
    });
    for(const event of ['waiting', 'pause', 'ended', 'emptied']){
      el.addEventListener(event, stopped);
    }
  }
}
// Deck A：固定保留 #bgm-audio
function bgmGetDeckA(){
  if(bgmDeckA) return bgmDeckA;
  let el = null;
  try { el = (typeof document !== 'undefined' && document.getElementById('bgm-audio')) || (typeof document !== 'undefined' && document.createElement('audio')); }
  catch(e){ try{ el = new Audio(); }catch(e2){ return null; } }
  if(!el) return null;
  if(!el.loop) el.loop = true;
  if(!el.preload) el.preload = 'auto';
  el._bgmDeckId = 'A';
  bgmBindDeckEvents(el);
  bgmDeckA = el;
  return el;
}
// Deck B：按需动态创建隐藏 <audio id="bgm-audio-deck-b" preload="auto" loop>
function bgmGetDeckB(){
  if(bgmDeckB) return bgmDeckB;
  if(typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  let el = document.getElementById('bgm-audio-deck-b');
  if(!el){
    el = document.createElement('audio');
    el.id = 'bgm-audio-deck-b';
    el.preload = 'auto';
    el.loop = true;
    el.setAttribute('aria-hidden', 'true');
    el.style.display = 'none';
    const deckA = bgmDeckA || document.getElementById('bgm-audio');
    if(deckA && deckA.parentNode){
      deckA.parentNode.insertBefore(el, deckA.nextSibling);
    } else if(document.body){
      document.body.appendChild(el);
    }
  }
  if(!el.loop) el.loop = true;
  if(!el.preload) el.preload = 'auto';
  el._bgmDeckId = 'B';
  bgmBindDeckEvents(el);
  bgmDeckB = el;
  return el;
}
// 创建/获取持久的 DOM <audio> 元素（标准、可靠，优于 new Audio()）
function bgmAudio(){
  if(bgmEl) return bgmEl;
  const el = bgmGetDeckA();
  if(!el) return null;
  el.volume = bgmEffectiveVolume();
  bgmEl = el;
  return el;
}
function bgmPickAlternateDeck(prev){
  if(!bgmCanDualDeck()) return bgmGetDeckA();
  const deckA = bgmGetDeckA();
  if(prev && prev === deckA){
    const deckB = bgmGetDeckB();
    if(deckB) return deckB;
  }
  return deckA;
}
function encodeAudioPath(file){
  return String(file || '').split('/').map(seg => encodeURIComponent(seg)).join('/');
}
function bgmIsActuallyPlaying(){
  const el = bgmEl || (typeof document !== 'undefined' ? document.getElementById('bgm-audio') : null);
  if(!el || !bgmKey || !el.src) return false;
  if(bgmMuted || muted || bgmVolume <= 0.001) return false;
  return bgmPlaybackStarted && !bgmPendingPlay && !el.paused && !el.ended && el.readyState >= 3;
}
function bgmGetState(){
  const el = bgmEl || (typeof document !== 'undefined' ? document.getElementById('bgm-audio') : null);
  return {
    key: bgmKey,
    type: bgmCurType,
    sceneType: sceneBgmType,
    loc: bgmLoc,
    volume: bgmVolume,
    duckGain: bgmDuckGain,
    muted: isMuted(),
    unlocked: bgmUnlocked,
    pendingPlay: bgmPendingPlay,
    playing: bgmIsActuallyPlaying(),
    paused: el ? !!el.paused : true,
    src: el ? (el.getAttribute('src') || el.src || '') : '',
    deck: el && el._bgmDeckId ? el._bgmDeckId : 'A',
    overlays: bgmOverlayStack.map(o => o.tag)
  };
}
function bgmRequestPlay(el){
  const seq = _bgmSeq;
  const onRejected = ()=>{
    if(seq !== _bgmSeq || el !== bgmEl) return;
    bgmPendingPlay = true;
    bgmPlaybackStarted = false;
    bgmCancelFade(el);
    bgmCancelCrossfade(true);
    el.volume = bgmEffectiveVolume();
    notifyBgmStateChange();
  };
  try {
    const p = el.play();
    if(p && typeof p.catch === 'function') p.catch(onRejected);
  } catch(e){ onRejected(); }
}
function bgmPlay(key, opts){
  opts = opts || {};
  const fade = opts.fade !== undefined ? !!opts.fade : true;
  const fadeOutMs = (typeof opts.fadeOutMs === 'number' && Number.isFinite(opts.fadeOutMs))
    ? Math.max(0, opts.fadeOutMs)
    : 550;
  const fadeInMs = (typeof opts.fadeInMs === 'number' && Number.isFinite(opts.fadeInMs))
    ? Math.max(0, opts.fadeInMs)
    : 600;
  const shouldFadeOut = fade && fadeOutMs > 0;
  const shouldFadeIn = fade && fadeInMs > 0;
  if(!key) return;
  const file = BGM_FILES[key]; if(!file) return;
  const resolvedType = opts.type !== undefined ? opts.type : bgmResolveTypeForKey(key);
  if(bgmKey === key && bgmEl && !bgmEl.paused && !bgmPendingPlay){
    bgmCurType = resolvedType;
    const wantVol = bgmEffectiveVolume(key);
    if(!bgmEl._fadeIv && !bgmEl._fadeRaf && !_bgmCrossfadeRaf && Math.abs((bgmEl.volume || 0) - wantVol) > 0.01){
      try { bgmEl.volume = wantVol; } catch(e){}
    }
    notifyBgmStateChange();
    return;
  }
  const seq = ++_bgmSeq;
  const prev = bgmEl;
  const prevKey = bgmKey;
  const wasBlocked = bgmPendingPlay;
  const titleStillLoading = prevKey === TITLE_BGM_KEY && !bgmPlaybackStarted;
  bgmKey = key;
  bgmCurType = resolvedType;

  // 真实浏览器：双 Audio Deck（A/B）+ rAF 等功率交叉淡化（cos 淡出 / sin 淡入，绝不接 createMediaElementSource）
  if(bgmCanDualDeck()){
    bgmCancelCrossfade(true);
    const prevPlaying = !!(prev && prev.src && !prev.paused && !wasBlocked && !titleStillLoading);
    if(prevPlaying && shouldFadeOut){
      const nextEl = bgmPickAlternateDeck(prev);
      if(nextEl && nextEl !== prev){
        bgmCancelFade(prev);
        bgmCancelFade(nextEl);
        prev._bgmTrackKey = prevKey;
        nextEl._bgmTrackKey = key;
        const targetVol = bgmEffectiveVolume(key);
        bgmPlaybackStarted = false;
        bgmPendingPlay = false;
        try { nextEl.src = encodeAudioPath(file); nextEl.loop = true; } catch(e){ return; }
        bgmEl = nextEl;
        try { nextEl.volume = (shouldFadeIn && targetVol > 0) ? 0 : targetVol; } catch(e){}
        bgmRequestPlay(nextEl);
        bgmRunCrossfade(prev, prevKey, nextEl, key, fadeOutMs, (shouldFadeIn && targetVol > 0) ? fadeInMs : 0, seq);
        notifyBgmStateChange();
        return;
      }
    }
    if(prev){
      bgmCancelFade(prev);
      try { prev.volume = 0; prev.pause(); } catch(e){}
    }
    const el = bgmGetDeckA();
    if(!el) return;
    bgmStopOtherDecks(el);
    bgmCancelFade(el);
    el._bgmTrackKey = key;
    const targetVol = bgmEffectiveVolume(key);
    bgmPlaybackStarted = false;
    bgmPendingPlay = false;
    try { el.src = encodeAudioPath(file); el.loop = true; } catch(e){ return; }
    bgmEl = el;
    try { el.volume = (shouldFadeIn && targetVol > 0) ? 0 : targetVol; } catch(e){}
    bgmRequestPlay(el);
    if(shouldFadeIn && targetVol > 0){
      bgmFadeTo(el, targetVol, fadeInMs, null, 'sin-in');
    } else {
      bgmCancelFade(el);
      try { el.volume = targetVol; } catch(e){}
    }
    notifyBgmStateChange();
    return;
  }

  // 无 DOM / JSDOM 环境：优雅回退单 Deck（#bgm-audio）切曲
  const startNew = ()=>{
    if(_bgmSeq !== seq || bgmKey !== key) return; // 期间又被切换
    const el = bgmAudio(); if(!el) return;
    bgmCancelFade(el);
    el._bgmTrackKey = key;
    const targetVol = bgmEffectiveVolume(key);
    bgmPlaybackStarted = false;
    bgmPendingPlay = false;
    try { el.src = encodeAudioPath(file); el.loop = true; } catch(e){ return; } // 逐段 encodeURIComponent 编码空格与 &
    bgmEl = el;
    if(shouldFadeIn && targetVol > 0){
      try { el.volume = 0; } catch(e){}
    } else {
      try { el.volume = targetVol; } catch(e){}
    }
    bgmRequestPlay(el);
    // 淡入；非淡入、fadeInMs===0 或静音状态直接以目标有效音量瞬发起播（修复音乐室淡出后静音播放与静音泄漏）
    if(shouldFadeIn && targetVol > 0){
      bgmFadeTo(el, targetVol, fadeInMs);
    } else {
      bgmCancelFade(el);
      try { el.volume = targetVol; } catch(e){}
    }
    notifyBgmStateChange();
  };
  if(prev && prev.src && shouldFadeOut && !wasBlocked && !titleStillLoading){
    bgmCancelFade(prev);
    try{ prev.volume = Math.min(prev.volume, bgmEffectiveVolume(prevKey)); }catch(e){}
    bgmFadeTo(prev, 0, fadeOutMs, ()=>{
      if(_bgmSeq === seq && bgmKey === key){
        startNew();
      } else if(!bgmKey){
        bgmCancelFade(prev);
        try{ prev.pause(); }catch(e){}
      }
    });
  } else {
    if(prev){
      bgmCancelFade(prev);
      try{ prev.pause(); }catch(e){}
    }
    startNew();
  }
}
function bgmPlayTitle(opts){
  opts = opts || {};
  bgmUserPausedTitle = false;
  sceneBgmType = null;
  bgmLoc = null;
  bgmOverlayStack = [];
  bgmCurType = 'title';
  bgmPlay(TITLE_BGM_KEY, { fade: opts.fade !== undefined ? !!opts.fade : true, type: 'title' });
}
// 用户手势后解锁音频（浏览器自动播放限制）——任何用户交互都会尝试恢复
function bgmUnlock(){
  bgmUnlocked = true;
  try {
    if(ACTX && ACTX.state === 'suspended' && typeof ACTX.resume === 'function'){
      const rp = ACTX.resume();
      if(rp && rp.catch) rp.catch(()=>{});
    }
  } catch(e){}
  try {
    if(typeof window !== 'undefined' && window.CrystalSFX && typeof window.CrystalSFX.unlock === 'function'){
      window.CrystalSFX.unlock();
    }
  } catch(e){}
  try {
    if(typeof window !== 'undefined' && window.VoiceEngine && typeof window.VoiceEngine.unlock === 'function'){
      window.VoiceEngine.unlock();
    }
  } catch(e){}
  if(bgmKey && bgmEl && bgmEl.src && (bgmEl.paused || bgmPendingPlay || !bgmPlaybackStarted)){
    const targetVol = bgmEffectiveVolume();
    if(!bgmEl._fadeIv && !bgmEl._fadeRaf && !_bgmCrossfadeRaf){
      try { bgmEl.volume = targetVol; } catch(e){}
    }
    bgmRequestPlay(bgmEl);
  } else if(!bgmKey && !isMuted() && !bgmUserPausedTitle && bgmIsTitleScreenVisible() && !isJsdomEnv()){
    bgmPlayTitle({ fade: false });
  }
}
// 全局解锁：捕获阶段监听首次用户交互，确保任何进入路径都能立刻唤醒标题曲与音效
let _bgmGlobalBound = false;
let bgmWakeButton = null;
function bgmButtonNeedsWake(){
  return !isMuted() && bgmVolume > 0.001 && !bgmIsActuallyPlaying() &&
    (!!bgmKey || bgmIsTitleScreenVisible());
}
function bgmBindGlobalUnlock(){
  if(_bgmGlobalBound || typeof window === 'undefined') return;
  _bgmGlobalBound = true;
  const handler = ev=>{
    const btn = ev.target && ev.target.closest && ev.target.closest('#btn-title-mute, #btn-mute');
    if(ev.type === 'keydown' || ev.type === 'pointerdown'){
      if(ev.repeat) return;
      const activates = ev.type === 'pointerdown' || ev.key === 'Enter' || ev.key === ' ';
      // 音效模块也会在 document 捕获阶段解锁。记住按下时的意图，供 click 消费。
      bgmWakeButton = activates && btn && bgmButtonNeedsWake() ? btn : null;
    }
    if(btn && (ev.type !== 'keydown' || ev.key === 'Enter' || ev.key === ' ')) return;
    if(ev.type === 'click' && bgmUnlocked && !bgmPendingPlay && bgmEl && !bgmEl.paused) return;
    bgmUnlock();
  };
  for(const event of ['pointerdown', 'touchend', 'keydown', 'click']){
    window.addEventListener(event, handler, { capture: true, passive: true });
  }
}
// 背景类 → 情境类型的映射表（自由探索全覆盖：每个背景类都有确定类型）
const BG_CLASS_TYPE = {
  // 特殊/氛围类
  'bg-battle':'battle', 'bg-pick':'sacred', 'bg-duel':'duel', 'bg-title':'peaceful',
  'bg-void':'sad', 'bg-night':'relax', 'bg-snow':'relax', 'bg-forest':'suspense',
  'bg-beach':'cheerful', 'bg-plain':'peaceful', 'bg-room':'peaceful', 'bg-hall':'peaceful',
  'bg-school':'academy', 'bg-garden':'cheerful2', 'bg-study':'peaceful', 'bg-town':'cheerful',
  'bg-ending':'emotional',
  // 背景图类（地点/场景）
  'bg-img-title':'peaceful',
  'bg-img-nursery':'peaceful', 'bg-img-ownroom':'peaceful', 'bg-img-hallway':'peaceful', 'bg-img-parlor':'peaceful',
  'bg-img-garden':'cheerful2', 'bg-img-study':'peaceful', 'bg-img-dining':'cheerful2',
  'bg-img-kitchen':'cheerful2', 'bg-img-training':'academy', 'bg-img-balcony':'relax2',
  'bg-img-chapel':'sacred2', 'bg-img-cellar':'upset', 'bg-img-town':'cheerful',
  'bg-img-beach':'cheerful', 'bg-img-dorm':'relax1', 'bg-img-classroom':'academy',
  'bg-img-ice-classroom':'academy', 'bg-img-library':'academy', 'bg-img-cafeteria':'academy',
  'bg-img-clocktower':'academy', 'bg-img-flowerhouse':'relax2', 'bg-img-memorial':'emotional',
  'bg-img-auditorium':'sacred1', 'bg-img-forest':'suspense', 'bg-img-jikan':'peaceful2',
  'bg-img-uni':'academy', 'bg-img-plain':'journey',
  'bg-img-crosswalk-accident':'sad',
  'bg-img-classroom-locust':'upset',
  'bg-img-ice-canyon':'upset',
  'bg-img-chenglan-guild':'cheerful',
  'bg-img-north-forest':'suspense',
  'bg-img-glow-sheep-hill':'relax2',
  'bg-img-northwind-tavern':'relax1',
  'bg-img-border-snowroad':'journey',
  'bg-img-manor-ownroom-night':'relax1',
  'bg-img-manor-hallway-fire-night':'upset',
  'bg-img-manor-secret-passage-night':'upset',
  'bg-img-manor-escape-snow-night':'sad1',
  'bg-img-academy-gate-court':'academy1',
  'bg-img-academy-teaching-cloister':'academy2',
  'bg-img-capital-old-belltower-night':'relax2',
  'bg-img-capital-old-lane-rain-night':'relax1',
  'bg-img-night':'relax',
};
// 依据 bg 类 / phase / loc 决定情境类型或单曲 key。兜底 peaceful，保证全覆盖。
function bgmTypeForBg(cls, phase, loc){
  const c = cls || '';
  // 逐类查映射表，返回首个命中的类型或单曲 key
  const tokens = c.split(/\s+/);
  for(const t of tokens){
    if(t === 'bg-img-training' && (loc === 'training' || phase === 'childhood' || phase === 'youth')) return 'peaceful2';
    const typ = BG_CLASS_TYPE[t];
    if(typ) return typ;
  }
  // 旅途/结局基调覆盖（即使 bg 类未单独列出）
  if(phase==='journey' || phase==='finale') return 'sacred';
  return 'peaceful';
}
// 按类型或单曲 key 播放：同类型/同曲不打断；支持 'none'/'silence' 静默留白、单曲 key 精准直锁、opts.key 锁定首播曲与自定义 fadeOutMs/fadeInMs；切换类型时在同组曲目间顺序轮换
function bgmPlayType(typeOrKey, opts){
  opts = opts || {};
  const force = !!opts.force;
  const fade = opts.fade !== undefined ? !!opts.fade : true;
  if(typeOrKey === 'none' || typeOrKey === 'silence'){
    const fadeOutMs = (typeof opts.fadeOutMs === 'number' && Number.isFinite(opts.fadeOutMs)) ? Math.max(0, opts.fadeOutMs) : 450;
    bgmStop(fade, { preserveContext: true, fadeOutMs });
    return;
  }
  const directKey = (!opts.key && BGM_FILES[typeOrKey]) ? typeOrKey : null;
  const preferKey = (opts.key && BGM_FILES[opts.key]) ? opts.key : directKey;
  const resolvedType = BGM_GROUPS[typeOrKey] ? typeOrKey : (preferKey ? bgmResolveTypeForKey(preferKey) : null);
  const group = resolvedType ? BGM_GROUPS[resolvedType] : null;
  if(!preferKey && (!group || !group.length)) return;
  const playOpts = { fade, type: resolvedType || typeOrKey };
  if(opts.fadeOutMs !== undefined) playOpts.fadeOutMs = opts.fadeOutMs;
  if(opts.fadeInMs !== undefined) playOpts.fadeInMs = opts.fadeInMs;
  if(preferKey){
    if(!force && bgmKey === preferKey && bgmEl){
      bgmCurType = resolvedType || typeOrKey;
      return;
    }
    if(group){
      const ki = group.indexOf(preferKey);
      if(ki >= 0) bgmGroupIdx[resolvedType] = ki;
    }
    bgmCurType = resolvedType || typeOrKey;
    bgmPlay(preferKey, playOpts);
    return;
  }
  if(!force && bgmEl && (bgmCurType === resolvedType || (group.length === 1 && bgmKey === group[0]))){
    bgmCurType = resolvedType;
    return; // 同类型或同曲继续，不打断（不看 paused，避免同类型地点/续接分支误切换曲）
  }
  const idx = ((bgmGroupIdx[resolvedType] ?? -1) + 1) % group.length;
  bgmGroupIdx[resolvedType] = idx;
  bgmCurType = resolvedType;
  bgmPlay(group[idx], playOpts);
}
// 场景开始/切曲：记录场景 bgm 并播放，贯穿整个场景；支持 'none'/'silence' 静默留白与单曲 key 直锁，默认同类型/同曲不强行断音换歌
function bgmSceneStart(typeOrKey, opts){
  opts = opts || {};
  bgmLoc = null; // 场景开始时重置地点跟踪，场景结束后自由探索会按当前地点切回音乐
  if(typeOrKey === 'none' || typeOrKey === 'silence'){
    sceneBgmType = 'none';
    const fadeOutMs = (typeof opts.fadeOutMs === 'number' && Number.isFinite(opts.fadeOutMs)) ? Math.max(0, opts.fadeOutMs) : 450;
    bgmStop(opts.fade !== undefined ? !!opts.fade : true, { preserveContext: true, fadeOutMs });
    return;
  }
  sceneBgmType = typeOrKey || null;
  if(typeOrKey){
    const playOpts = { force: !!opts.force };
    if(opts.fade !== undefined) playOpts.fade = !!opts.fade;
    if(opts.fadeOutMs !== undefined) playOpts.fadeOutMs = opts.fadeOutMs;
    if(opts.fadeInMs !== undefined) playOpts.fadeInMs = opts.fadeInMs;
    if(opts.key !== undefined) playOpts.key = opts.key;
    bgmPlayType(typeOrKey, playOpts);
  }
}
// 场景续播：恢复当前剧情场景配乐，若已处自由探索/标题页则交由上下文恢复
function bgmSceneResume(){
  if(sceneBgmType === 'none' || sceneBgmType === 'silence'){
    bgmStop(true, { preserveContext: true, fadeOutMs: 450 });
    return;
  }
  if(sceneBgmType){
    bgmPlayType(sceneBgmType, { force: false });
    return;
  }
  bgmRestoreContext();
}
// 特殊状态结束后恢复到场景 bgm（自由探索或标题态亦自动回正，避免战乐/仪式乐残留）
function bgmRestoreScene(){
  if(sceneBgmType === 'none' || sceneBgmType === 'silence'){
    bgmStop(true, { preserveContext: true, fadeOutMs: 450 });
    return;
  }
  if(sceneBgmType){
    bgmPlayType(sceneBgmType, { force: false });
    return;
  }
  bgmRestoreContext();
}
// 全屏氛围覆盖层 BGM 栈（演武大厅 / 冰晶宫殿推演盘 / 双轨终幕）
function bgmEnterOverlay(tag, type, opts){
  opts = opts || {};
  if(!tag || !type) return;
  const preferKey = (opts.key && BGM_FILES[opts.key]) ? opts.key : null;
  bgmOverlayStack = bgmOverlayStack.filter(item => item.tag !== tag);
  bgmOverlayStack.push({ tag, type, key: preferKey });
  bgmPlayType(type, {
    force: !!opts.force,
    fade: opts.fade !== undefined ? !!opts.fade : true,
    key: preferKey
  });
}
function bgmLeaveOverlay(tag){
  if(tag){
    const had = bgmOverlayStack.some(item => item.tag === tag);
    bgmOverlayStack = bgmOverlayStack.filter(item => item.tag !== tag);
    if(!had && bgmOverlayStack.length === 0) return;
  } else {
    bgmOverlayStack = [];
  }
  bgmRestoreContext();
}
function bgmEnterArenaHub(){
  bgmEnterOverlay('arena', 'duel', { force: false, fade: true, key: 'duel2' });
}
function bgmLeaveArenaHub(returnToTitle){
  bgmOverlayStack = bgmOverlayStack.filter(item => item.tag !== 'arena');
  if(returnToTitle || bgmIsTitleScreenVisible()){
    bgmPlayTitle({ fade: true });
    return;
  }
  bgmRestoreContext();
}
// 强敌二阶段/领主波次切曲强化：支持显式 preferKey（如 boss_finale / battle2）；默认优先升级至 battle2
function bgmShiftBattlePhase2(preferKey){
  if(preferKey && BGM_FILES[preferKey]){
    const targetType = bgmResolveTypeForKey(preferKey) || 'battle';
    bgmCurType = targetType;
    const grp = BGM_GROUPS[targetType];
    if(Array.isArray(grp)){
      const gi = grp.indexOf(preferKey);
      if(gi >= 0) bgmGroupIdx[targetType] = gi;
    }
    if(bgmKey !== preferKey){
      bgmPlay(preferKey, { fade: true, type: targetType });
    }
    return;
  }
  const targetKey = (bgmKey === 'battle2') ? 'battle1' : 'battle2';
  bgmCurType = 'battle';
  bgmGroupIdx.battle = targetKey === 'battle2' ? 1 : 0;
  bgmPlay(targetKey, { fade: true, type: 'battle' });
}
// 依据当前真实舞台上下文精准恢复最合理的 BGM
function bgmRestoreContext(){
  if(typeof document !== 'undefined'){
    const bs = document.getElementById('battle-screen');
    const dedEl = document.getElementById('ice-deduction-modal');
    const endEl = document.getElementById('ending-screen');
    if(bs && !bs.classList.contains('hidden')
      && (!dedEl || dedEl.classList.contains('hidden'))
      && (!endEl || endEl.classList.contains('hidden'))){
      const curB = (typeof window !== 'undefined' && window.CombatEngine && typeof window.CombatEngine.getState === 'function')
        ? window.CombatEngine.getState()
        : null;
      if(curB && curB.over && !curB.won){
        if(bgmKey || bgmCurType) bgmStop(true, { preserveContext: true, fadeOutMs: 220 });
        return;
      }
      if(curB && curB.over && curB.won){
        if(curB.bgmType === 'none' || curB.bgmType === 'silence'){
          if(bgmKey || bgmCurType) bgmStop(true, { preserveContext: true, fadeOutMs: 220 });
          return;
        }
        const winKey = (curB.bgmKey && BGM_FILES[curB.bgmKey]) ? curB.bgmKey : 'victory1';
        const winType = (curB.bgmType && BGM_GROUPS[curB.bgmType]) ? curB.bgmType : (bgmResolveTypeForKey(winKey) || 'victory');
        bgmPlayType(winType, { force: false, fade: true, key: winKey });
        return;
      }
      const bKey = (curB && curB.bgmKey && BGM_FILES[curB.bgmKey]) ? curB.bgmKey : null;
      const rawType = (curB && curB.bgmType) || (bKey ? bgmResolveTypeForKey(bKey) : null) || 'battle';
      const bType = BGM_GROUPS[rawType] ? rawType : ((bKey && bgmResolveTypeForKey(bKey)) || 'battle');
      if(bKey){
        bgmPlayType(bType, { force: false, fade: true, key: bKey });
      } else if(bType === 'duel'){
        bgmPlayType('duel', { force: false, fade: true, key: 'duel1' });
      } else {
        bgmPlayType(bType, { force: false, fade: true });
      }
      return;
    }
  }
  if(bgmOverlayStack.length > 0){
    const top = bgmOverlayStack[bgmOverlayStack.length - 1];
    if(top && top.type){
      bgmPlayType(top.type, { force: false, fade: true, key: top.key || null });
      return;
    }
  }
  if(typeof document !== 'undefined'){
    const ao = document.getElementById('arena-overlay');
    if(ao && !ao.classList.contains('hidden')){
      bgmPlayType('duel', { force: false, fade: true, key: 'duel2' });
      return;
    }
    const endEl = document.getElementById('ending-screen');
    if(endEl && !endEl.classList.contains('hidden')){
      bgmPlayType('emotional', { force: false, fade: true });
      return;
    }
    const dedEl = document.getElementById('ice-deduction-modal');
    if(dedEl && !dedEl.classList.contains('hidden')){
      bgmPlayType('suspense', { force: false, fade: true });
      return;
    }
  }
  if(bgmIsTitleScreenVisible()){
    if(!bgmUserPausedTitle){
      bgmPlayTitle({ fade: true });
    }
    return;
  }
  if((sceneBgmType === 'none' || sceneBgmType === 'silence') && !(typeof S === 'object' && S && S.freeRoam)){
    if(bgmKey || bgmCurType) bgmStop(true, { preserveContext: true, fadeOutMs: 450 });
    return;
  }
  if(sceneBgmType && !(typeof S === 'object' && S && S.freeRoam)){
    bgmPlayType(sceneBgmType, { force: false });
    return;
  }
  if(typeof S === 'object' && S && S.freeRoam){
    bgmLoc = null;
    const locObj = (typeof LOCS === 'object' && LOCS && S.loc) ? LOCS[S.loc] : null;
    const targetBg = (locObj && locObj.bg) || S.bg || 'bg-room';
    bgmFreeRoam(targetBg, S.phase, S.loc);
    return;
  }
  if(typeof document !== 'undefined'){
    const bgEl = document.getElementById('bg');
    const cls = bgEl ? (bgEl.getAttribute('data-cls') || bgEl.className || '') : '';
    if(cls) bgmSyncFromBG(cls, typeof S === 'object' && S ? S.phase : null, typeof S === 'object' && S ? S.loc : null);
  }
}
// 自动为冰晶宫殿推演盘与双轨终幕挂载氛围切曲钩子（无侵入式、幂等）
function bgmAttachOverlayHooks(){
  if(typeof window === 'undefined') return;
  try {
    const afx = window.AmbientFX;
    if(afx && typeof afx.openDeductionBoard === 'function' && !afx.__bgmDeductionWrapped){
      afx.__bgmDeductionWrapped = true;
      const origOpen = afx.openDeductionBoard;
      const origClose = afx.closeDeductionBoard;
      afx.openDeductionBoard = function(config, onDone){
        const res = origOpen.call(this, config, onDone);
        if(res && !isJsdomEnv()){
          bgmEnterOverlay('deduction', 'suspense', { force: false, fade: true });
        }
        return res;
      };
      if(typeof origClose === 'function'){
        afx.closeDeductionBoard = function(skipped){
          const res = origClose.call(this, skipped);
          if(!isJsdomEnv()) bgmLeaveOverlay('deduction');
          return res;
        };
      }
    }
  } catch(e){}
  try {
    const rh = window.RaisingHub;
    if(rh && typeof rh.showEndingScreen === 'function' && !rh.__bgmEndingWrapped){
      rh.__bgmEndingWrapped = true;
      const origShow = rh.showEndingScreen;
      const origClose = rh.closeEndingScreen;
      rh.showEndingScreen = function(optionalId, opts){
        const res = origShow.call(this, optionalId, opts);
        if(res && !isJsdomEnv()){
          bgmEnterOverlay('ending', 'emotional', { force: false, fade: true });
        }
        return res;
      };
      if(typeof origClose === 'function'){
        rh.closeEndingScreen = function(){
          const res = origClose.call(this);
          if(!isJsdomEnv()) bgmLeaveOverlay('ending');
          return res;
        };
      }
    }
  } catch(e){}
}
// 自由探索：进入地点时按背景推断（仅 freeRoam 状态生效，剧情中不覆盖场景 bgm）
function bgmFreeRoam(cls, phase, loc){
  if(!S.freeRoam) return;          // 剧情中保持场景 bgm
  const type = bgmTypeForBg(cls, phase, loc);
  if(!type) return;
  // 只有在「确实切换到了新地点」或「当前乐曲类型/单曲已偏离本房间氛围（例如刚退出战斗/演武）」时才切曲
  const matchesCur = BGM_FILES[type] ? (bgmKey === type) : (bgmCurType === type);
  if(bgmLoc === loc && matchesCur && bgmEl) return;
  bgmLoc = loc;
  // 不带 force：同类型/同曲地点之间（如育婴室→起居室，花园→餐厅）不换曲、继续播；
  // 切换到不同类型/不同单曲地点时才切曲（由 bgmPlayType 内部不打断逻辑决定）
  bgmPlayType(type);
}
function bgmSyncFromBG(cls, phase, loc){
  const type = bgmTypeForBg(cls, phase, loc);
  if(!type) return;
  bgmPlayType(type);
}
function bgmApplyMute(){
  const target = bgmEffectiveVolume();
  if(target <= 0 && bgmOutEl){
    bgmCancelCrossfade(true);
  }
  if(!bgmEl){
    if(target > 0 && bgmIsTitleScreenVisible() && !isJsdomEnv()){
      bgmPlayTitle({ fade: true });
    }
    notifyBgmStateChange();
    return;
  }
  bgmCancelFade(bgmEl);
  bgmFadeTo(bgmEl, target, target <= 0 ? 260 : 380, ()=>{ notifyBgmStateChange(); });
  notifyBgmStateChange();
}
function bgmSetVolume(v, opts){
  opts = opts || {};
  const n = Number(v);
  if(!Number.isFinite(n)) return bgmVolume;
  bgmVolume = Math.max(0, Math.min(1, n));
  const sa = getStorageAdapter();
  if(sa && typeof sa.patchSettings === 'function'){
    if(opts.syncSettings !== false && !opts.fromSettingsEvent){
      patchStorageSettingsSafe({ bgm: bgmVolume });
    }
  } else {
    try { localStorage.setItem(MUSIC_VOL_KEY, String(bgmVolume)); } catch(e){}
    if(opts.syncSettings !== false){
      try {
        const cur = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
        if(cur && typeof cur === 'object'){
          cur.bgm = bgmVolume;
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(cur));
        }
      } catch(e){}
    }
    if(opts.syncVnPrefs !== false){
      try {
        const raw = JSON.parse(localStorage.getItem(VN_PREFS_KEY) || '{}');
        if(raw && typeof raw === 'object'){
          raw.bgmVol = bgmVolume;
          localStorage.setItem(VN_PREFS_KEY, JSON.stringify(raw));
        }
      } catch(e){}
    }
  }
  if(bgmEl && !_bgmCrossfadeRaf){
    bgmCancelFade(bgmEl);
    try { bgmEl.volume = bgmEffectiveVolume(); } catch(e){}
  }
  try {
    const pct = Math.round(bgmVolume * 100);
    const sl = typeof document !== 'undefined' ? document.getElementById('set-bgm') : null;
    if(sl && Number(sl.value) !== pct) sl.value = String(pct);
    const vl = typeof document !== 'undefined' ? document.getElementById('set-bgm-val') : null;
    if(vl) vl.textContent = pct + '%';
  } catch(e){}
  if(!_inBgmSync && opts.notifyVnUx !== false){
    _inBgmSync = true;
    try {
      if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.syncExternalAudioPrefs === 'function'){
        window.VNUx.syncExternalAudioPrefs({ bgmVol: bgmVolume });
      }
    } catch(e){}
    finally { _inBgmSync = false; }
  }
  notifyBgmStateChange();
  return bgmVolume;
}
function setMuted(m, opts){
  opts = opts || {};
  const next = !!m;
  muted = next;
  bgmMuted = next;
  if(!next) bgmUserPausedTitle = false;
  const sa = getStorageAdapter();
  if(sa && typeof sa.patchSettings === 'function'){
    if(opts.syncSettings !== false && !opts.fromSettingsEvent){
      patchStorageSettingsSafe({ muted: next, bgmMuted: next });
    }
  } else {
    try { localStorage.setItem(MUTE_KEY, next ? '1' : '0'); } catch(e){}
    try { localStorage.setItem(BGM_MUTE_KEY, next ? '1' : '0'); } catch(e){}
  }
  try {
    if(typeof window !== 'undefined' && window.CrystalSFX && typeof window.CrystalSFX.setMuted === 'function'){
      window.CrystalSFX.setMuted(next);
    }
  } catch(e){}
  try {
    if(typeof window !== 'undefined' && window.VoiceEngine && typeof window.VoiceEngine.syncMuted === 'function'){
      window.VoiceEngine.syncMuted(next);
    }
  } catch(e){}
  if(!next) bgmUnlock();
  bgmApplyMute();
  return next;
}
function isMuted(){
  return !!(muted || bgmMuted);
}
function bgmSetMuted(m){
  return setMuted(m);
}
function bgmToggleMute(){
  return setMuted(!isMuted());
}

// ========== PORTRAITS ==========
const PORTRAIT_FILES = {
  // ==== 希尔维亚（主角）三阶段 ====
  sylvia_child_normal:'assets/portraits/sylvia_child_normal.webp',
  sylvia_child_smile:'assets/portraits/sylvia_child_smile.webp',
  sylvia_child_happy:'assets/portraits/sylvia_child_happy.webp',
  sylvia_child_sad:'assets/portraits/sylvia_child_sad.webp',
  sylvia_child_serious:'assets/portraits/sylvia_child_serious.webp',
  sylvia_child_surprised:'assets/portraits/sylvia_child_surprised.webp',
  sylvia_young_normal:'assets/portraits/sylvia_young_normal.webp',
  sylvia_young_smile:'assets/portraits/sylvia_young_smile.webp',
  sylvia_young_happy:'assets/portraits/sylvia_young_happy.webp',
  sylvia_young_sad:'assets/portraits/sylvia_young_sad.webp',
  sylvia_young_serious:'assets/portraits/sylvia_young_serious.webp',
  sylvia_young_shy:'assets/portraits/sylvia_young_shy.webp',
  sylvia_young_surprised:'assets/portraits/sylvia_young_surprised.webp',
  sylvia_young_teary:'assets/portraits/sylvia_young_teary.webp',
  sylvia_young_wink:'assets/portraits/sylvia_young_wink.webp',
  sylvia_teenage_normal:'assets/portraits/sylvia_teenage_normal.webp',
  sylvia_teenage_smile:'assets/portraits/sylvia_teenage_smile.webp',
  sylvia_teenage_happy:'assets/portraits/sylvia_teenage_happy.webp',
  sylvia_teenage_sad:'assets/portraits/sylvia_teenage_sad.webp',
  sylvia_teenage_serious:'assets/portraits/sylvia_teenage_serious.webp',
  sylvia_teenage_sleepy:'assets/portraits/sylvia_teenage_sleepy.webp',
  sylvia_teenage_surprised:'assets/portraits/sylvia_teenage_surprised.webp',
  sylvia_teenage_teary:'assets/portraits/sylvia_teenage_teary.webp',
  sylvia_teenage_wink:'assets/portraits/sylvia_teenage_wink.webp',
  // 兜底：缺表情落到该档 normal
  sylvia_child:'assets/portraits/sylvia_child_normal.webp',
  sylvia_normal:'assets/portraits/sylvia_young_normal.webp',
  // ==== 贝阿特丽丝（姐姐=主角+2岁）三阶段 ====
  beatrice_child_normal:'assets/portraits/beatrice_child_normal.webp',
  beatrice_young_normal:'assets/portraits/beatrice_young_normal.webp',
  beatrice_teenage_normal:'assets/portraits/beatrice_teenage_normal.webp',
  // 兜底：缺表情落到该档 normal
  beatrice_child:'assets/portraits/beatrice_child_normal.webp',
  beatrice_normal:'assets/portraits/beatrice_young_normal.webp',
  // ==== 爱丽丝（妹妹=主角-2岁）三阶段 ====
  alice_child_normal:'assets/portraits/alice_child_normal.webp',
  alice_young_normal:'assets/portraits/alice_young_normal.webp',
  alice_teenage_normal:'assets/portraits/alice_teenage_normal.webp',
  // 兜底：缺表情落到该档 normal
  alice_child:'assets/portraits/alice_child_normal.webp',
  alice_normal:'assets/portraits/alice_young_normal.webp',
  sophia_normal:'assets/portraits/sophia_normal.webp',
  claude_normal:'assets/portraits/claude_normal.webp',
  noelle_normal:'assets/portraits/noelle_normal.webp',
  emma_normal:'assets/portraits/emma_normal.webp',
  charlotte_normal:'assets/portraits/charlotte_normal.webp',
  aino_normal:'assets/portraits/aino_normal.webp',
  aino_smile:'assets/portraits/aino_smile.webp',
  aino_serious:'assets/portraits/aino_serious.webp',
  aino_shy:'assets/portraits/aino_shy.webp',
  helena_normal:'assets/portraits/helena_normal.webp',
  ajun_normal:'assets/portraits/ajun_normal.webp',
  reno_normal:'assets/portraits/reno_normal.webp',
  yaoshen_normal:'assets/portraits/yaoshen_normal.webp',
  jilan_normal:'assets/portraits/jilan_normal.webp',
  ji_normal:'assets/portraits/ji_normal.webp',
  hol_normal:'assets/portraits/hol_normal.webp',
  fashen_normal:'assets/portraits/fashen_normal.webp',
  anna_normal:'assets/portraits/anna_normal.webp',
  teacher_normal:'assets/portraits/teacher_normal.webp',
  lecturer_normal:'assets/portraits/magic_teacher.webp',
  instructor_normal:'assets/portraits/sword_instructor.webp',
  huke_normal:'assets/portraits/huke_normal.webp',
  maid_normal:'assets/portraits/maid_normal.webp',
  maid_noble:'assets/portraits/maid_noble.webp',
  maid_strict:'assets/portraits/maid_strict.webp',
  teacher_middle_normal:'assets/portraits/teacher_middle.webp',
  merchant_bakery_normal:'assets/portraits/merchant_bakery.webp',
  merchant_jewel_normal:'assets/portraits/merchant_jewel.webp',
  blackmarket_merchant_normal:'assets/portraits/blackmarket_merchant_normal.webp',
  jewel_merchant_normal:'assets/portraits/jewel_merchant_normal.webp',
  jianshen_normal:'assets/portraits/jianshen_normal.webp',
  wanshen_normal:'assets/portraits/wanshen_normal.webp',
  fengshen_normal:'assets/portraits/fengshen_normal.webp',
  shengnu_normal:'assets/portraits/shengnu_normal.webp',
  moshen_normal:'assets/portraits/moshen_normal.webp',
  // ==== 希尔维亚（伪装·眷寒渔：黑发墨绿眼深绿发带） ====
  sylvia_disguise_normal:'assets/portraits/sylvia_disguise_normal.webp',
  // ==== 第三卷新增配角 ====
  masha_normal:'assets/portraits/masha_normal.webp',
  kyle_normal:'assets/portraits/kyle_normal.webp',
  mage_aurora_normal:'assets/portraits/mage_aurora_normal.webp',
  axu_normal:'assets/portraits/axu_normal.webp',
  jiqing_normal:'assets/portraits/jiqing_normal.webp',
  servant_a_normal:'assets/portraits/servant_a_normal.webp',
  lein_normal:'assets/portraits/lein_normal.webp',
  peilin_normal:'assets/portraits/peilin_normal.webp',
  // ==== V2 精细场景表情差分（42 张，Path A 零抠图无损贴回） ====
  alice_child_reassured_wind_practice_smile:'assets/portraits/alice_child_reassured_wind_practice_smile.webp',
  alice_child_tentative_first_call_gaze:'assets/portraits/alice_child_tentative_first_call_gaze.webp',
  alice_teenage_hollow_quiet_downcast:'assets/portraits/alice_teenage_hollow_quiet_downcast.webp',
  alice_teenage_quiet_steadfast_vow:'assets/portraits/alice_teenage_quiet_steadfast_vow.webp',
  alice_teenage_silent_grief_tears_glint:'assets/portraits/alice_teenage_silent_grief_tears_glint.webp',
  alice_teenage_soft_nostalgic_micro_smile:'assets/portraits/alice_teenage_soft_nostalgic_micro_smile.webp',
  alice_teenage_subtle_averted_glance:'assets/portraits/alice_teenage_subtle_averted_glance.webp',
  beatrice_teenage_brave_held_narrow_smile:'assets/portraits/beatrice_teenage_brave_held_narrow_smile.webp',
  beatrice_teenage_firm_protective_resolve:'assets/portraits/beatrice_teenage_firm_protective_resolve.webp',
  beatrice_teenage_quiet_guilty_downcast:'assets/portraits/beatrice_teenage_quiet_guilty_downcast.webp',
  beatrice_teenage_restrained_brimming_tears:'assets/portraits/beatrice_teenage_restrained_brimming_tears.webp',
  beatrice_teenage_warm_proud_gentle_smile:'assets/portraits/beatrice_teenage_warm_proud_gentle_smile.webp',
  beatrice_young_earnest_household_guard_resolve:'assets/portraits/beatrice_young_earnest_household_guard_resolve.webp',
  charlotte_cool_formal_challenge_focus:'assets/portraits/charlotte_cool_formal_challenge_focus.webp',
  charlotte_guarded_private_side_glance:'assets/portraits/charlotte_guarded_private_side_glance.webp',
  claude_decisive_escape_focus:'assets/portraits/claude_decisive_escape_focus.webp',
  claude_tender_farewell_tear_glint:'assets/portraits/claude_tender_farewell_tear_glint.webp',
  fengshen_bright_reassuring_rescue_smile:'assets/portraits/fengshen_bright_reassuring_rescue_smile.webp',
  fengshen_startled_recognition_soft_gaze:'assets/portraits/fengshen_startled_recognition_soft_gaze.webp',
  helena_bright_iceflower_delight_smile:'assets/portraits/helena_bright_iceflower_delight_smile.webp',
  helena_soft_sunset_gratitude_smile:'assets/portraits/helena_soft_sunset_gratitude_smile.webp',
  ji_quiet_proud_gifting_smile:'assets/portraits/ji_quiet_proud_gifting_smile.webp',
  jilan_bright_easy_gentle_smile:'assets/portraits/jilan_bright_easy_gentle_smile.webp',
  jilan_gentle_caught_off_guard:'assets/portraits/jilan_gentle_caught_off_guard.webp',
  jilan_quiet_parting_moist_eyes:'assets/portraits/jilan_quiet_parting_moist_eyes.webp',
  jilan_warm_courteous_welcome_smile:'assets/portraits/jilan_warm_courteous_welcome_smile.webp',
  jilan_wistful_quiet_downcast:'assets/portraits/jilan_wistful_quiet_downcast.webp',
  noelle_guarded_bookish_side_glance:'assets/portraits/noelle_guarded_bookish_side_glance.webp',
  noelle_precise_classroom_assessment:'assets/portraits/noelle_precise_classroom_assessment.webp',
  reno_pained_waking_realization:'assets/portraits/reno_pained_waking_realization.webp',
  reno_sharp_corridor_intercept_focus:'assets/portraits/reno_sharp_corridor_intercept_focus.webp',
  sophia_steady_shielding_resolve:'assets/portraits/sophia_steady_shielding_resolve.webp',
  sophia_tender_maternal_moist_gaze:'assets/portraits/sophia_tender_maternal_moist_gaze.webp',
  sylvia_child_still_mana_sense_focus:'assets/portraits/sylvia_child_still_mana_sense_focus.webp',
  sylvia_disguise_calm_polite_micro_smile:'assets/portraits/sylvia_disguise_calm_polite_micro_smile.webp',
  sylvia_disguise_cold_guarded_alert:'assets/portraits/sylvia_disguise_cold_guarded_alert.webp',
  sylvia_disguise_suppressed_moist_eyes:'assets/portraits/sylvia_disguise_suppressed_moist_eyes.webp',
  sylvia_disguise_tiny_thawed_warm_smile:'assets/portraits/sylvia_disguise_tiny_thawed_warm_smile.webp',
  sylvia_disguise_tired_quiet_mourning:'assets/portraits/sylvia_disguise_tired_quiet_mourning.webp',
  sylvia_teenage_gentle_sisterly_smile:'assets/portraits/sylvia_teenage_gentle_sisterly_smile.webp',
  sylvia_teenage_quiet_amused_smile:'assets/portraits/sylvia_teenage_quiet_amused_smile.webp',
  sylvia_teenage_soft_relief_smile:'assets/portraits/sylvia_teenage_soft_relief_smile.webp',
};
// 各角色相对主角的年龄差：姐姐=+2，妹妹=-2，其余角色=0（父母/师长等一律用成年档）
function charAgeDelta(charId){
  if(charId==='beatrice') return 2;
  if(charId==='alice') return -2;
  return 0;
}
// 返回该角色在剧情中的「自己年龄」（主角年龄 ± 差值）
function charAgeY(charId){
  return Math.max(0, S.ageY + (charAgeDelta(charId)||0));
}
// 立绘年龄档位：0=未命名(隐藏) 1=child(0-5) 2=youth(6-11) 3=normal(12+)
function portraitTierForAge(ageY){
  if(ageY <= 5) return 1;      // child
  if(ageY <= 11) return 2;     // youth
  return 3;                    // normal
}
function sylviaPortraitUnlocked(){
  return !!(flag('named') || (S.ageY || 0) >= 1 || S.alias);
}
function portraitAgeTier(){
  if(!sylviaPortraitUnlocked()) return 0;
  return portraitTierForAge(S.ageY);
}
function portraitAgeTierFor(charId){
  // 主角用 portraitAgeTier()（含未命名隐藏）；其他角色按自己年龄
  if(charId==='sylvia') return portraitAgeTier();
  return portraitTierForAge(charAgeY(charId));
}
// 阶段名：用于拼立绘文件名 <id>_<阶段>_<表情>（如 alice_child_normal、sylvia_young_normal）
function portraitTierName(tier){
  return tier===1 ? 'child' : tier===2 ? 'young' : 'teenage';
}
const FAILED_PORTRAIT_URLS = new Set();

function resolvePortraitFallback(charId, emotion, look='auto'){
  if(charId==='sylvia'){
    if(!sylviaPortraitUnlocked()) return null;
    const sc = currentScene && SCENES[currentScene];
    if(look === 'disguise' || look === 'auto' && S.alias==='眷寒渔' && !(sc && sc.useOriginalSylvia)){
      return PORTRAIT_FILES.sylvia_disguise_normal;
    }
  }
  const tier = portraitAgeTierFor(charId);
  const tn = portraitTierName(tier);
  return PORTRAIT_FILES[`${charId}_${tn}_normal`]
    || PORTRAIT_FILES[`${charId}_normal`]
    || PORTRAIT_FILES[`${charId}_child`]
    || null;
}

function resolvePortrait(charId, emotion, look='auto'){
  const emo = emotion || 'normal';
  if(charId==='sylvia'){
    if(!sylviaPortraitUnlocked()) return null; // hidden before naming
    const sc = currentScene && SCENES[currentScene];
    if(look === 'disguise' || look === 'auto' && S.alias==='眷寒渔' && !(sc && sc.useOriginalSylvia)){
      return PORTRAIT_FILES[`sylvia_disguise_${emo}`] || PORTRAIT_FILES.sylvia_disguise_normal;
    }
  }
  const tier = portraitAgeTierFor(charId);
  const tn = portraitTierName(tier);
  // 优先：<id>_<阶段>_<表情>（如 alice_child_happy、sylvia_young_normal）
  const tiered = PORTRAIT_FILES[`${charId}_${tn}_${emo}`];
  if(tiered && !FAILED_PORTRAIT_URLS.has(tiered)) return tiered;
  // 其次：<id>_<阶段>_normal
  const tieredN = PORTRAIT_FILES[`${charId}_${tn}_normal`];
  if(tieredN && !FAILED_PORTRAIT_URLS.has(tieredN)) return tieredN;
  // 再次：<id>_<表情>
  const plain = PORTRAIT_FILES[`${charId}_${emo}`];
  if(plain && !FAILED_PORTRAIT_URLS.has(plain)) return plain;
  // 最后：<id>_normal 或 child 兜底
  const norm = PORTRAIT_FILES[`${charId}_normal`];
  if(norm && !FAILED_PORTRAIT_URLS.has(norm)) return norm;
  return PORTRAIT_FILES[`${charId}_child`] || null;
}

const CSS_CHARS = {
  sylvia:['希尔维亚','❄️'], beatrice:['贝阿特丽丝','🔥'], alice:['爱丽丝','💨'],
  sophia:['索菲亚','💙'], claude:['克劳德','⚔️'], noelle:['诺艾儿','💧'],
  emma:['艾玛','🍮'], charlotte:['夏洛特','👑'], aino:['艾诺','🧊'],
  helena:['海伦娜','✨'], ajun:['阿琼','🌶'], reno:['雷纳德','🗺'],
  yaoshen:['药神','💊'], fashen:['法神','🔥'], fengshen:['风神','🌪️'],
  ji:['霁馆主','🗡️'], jilan:['霁岚','💜'], lein:['莱恩','🍃'],
  peilin:['沛霖','🍵'], huke:['虎克','👦'], maid:['女仆','🧹'],
  teacher:['家庭教师','📖'], hol:['霍尔','📘'], anna:['安娜·贝尔','💧'],
  lecturer:['中年教师','📜'], instructor:['剑术教官','⚔️'],
  teacher_middle:['中年教师','📜'], merchant_bakery:['点心店老板','🍞'],
  merchant_jewel:['首饰店老板','💎'], jianshen:['剑神','⚔️'],
  wanshen:['万神','🏹'], shengnu:['圣女','✨'], moshen:['魔神','🌑'],
  masha:['玛莎','📋'], kyle:['凯尔','🗡️'], mage_aurora:['女法师','🔮'],
  axu:['阿蓿','🐑'], jiqing:['霁清','✉️'], servant_a:['侍从','🕯️'],
};

// ========== CHARACTERS META ==========
const CHARS = {
  sylvia:{name:'希尔维亚·维斯特利亚', short:'希尔维亚', css:'sylvia', role:'我'},
  beatrice:{name:'贝阿特丽丝·维斯特利亚', short:'贝蒂', css:'beatrice', role:'姐姐'},
  alice:{name:'爱丽丝·维斯特利亚', short:'爱丽丝', css:'alice', role:'妹妹'},
  sophia:{name:'索菲亚·维斯特利亚', short:'母亲', css:'sophia', role:'母亲'},
  claude:{name:'克劳德·维斯特利亚', short:'父亲', css:'claude', role:'父亲'},
  noelle:{name:'诺艾儿', short:'诺艾儿', css:'noelle', role:'同学'},
  emma:{name:'艾玛·克莱尔', short:'艾玛', css:'emma', role:'室友'},
  charlotte:{name:'夏洛特·贝尔蒙', short:'夏洛特', css:'charlotte', role:'对手'},
  aino:{name:'艾诺·塔尔维', short:'艾诺', css:'aino', role:'冰系同学'},
  helena:{name:'海伦娜·德尔菲', short:'海伦娜', css:'helena', role:'交换生'},
  ajun:{name:'阿琼·普拉塔', short:'阿琼', css:'ajun', role:'巴依留学生'},
  reno:{name:'雷纳德·维斯特利亚', short:'叔叔', css:'reno', role:'叔叔'},
  yaoshen:{name:'药神', short:'药神', css:'yaoshen', role:'列强'},
  fashen:{name:'法神', short:'法神', css:'fashen', role:'校长'},
  ji:{name:'霁馆主', short:'霁叔', css:'ji', role:'剑术老师'},
  jilan:{name:'霁岚', short:'霁岚', css:'jilan', role:'剑馆'},
  lein:{name:'莱恩', short:'莱恩', css:'lein', role:'旅伴'},
  peilin:{name:'沛霖', short:'沛霖', css:'peilin', role:'药商'},
  huke:{name:'虎克', short:'虎克', css:'huke', role:'诺艾儿之弟'},
  hol:{name:'霍尔', short:'霍尔', css:'hol', role:'冰系导师'},
  anna:{name:'安娜·贝尔', short:'安娜', css:'anna', role:'水系导师'},
  teacher:{name:'家庭教师', short:'家庭教师', css:'teacher', role:'启蒙老师'},
  lecturer:{name:'中年教师', short:'中年教师', css:'teacher', role:'教务'},
  instructor:{name:'剑术教官', short:'教官', css:'instructor', role:'教官'},
  maid:{name:'女仆', short:'女仆', css:'maid', role:'女仆'},
  teacher_middle:{name:'中年教师', short:'中年教师', css:'teacher_middle', role:'教务'},
  merchant_bakery:{name:'点心店老板', short:'点心店老板', css:'merchant_bakery', role:'商贩'},
  merchant_jewel:{name:'首饰店老板', short:'首饰店老板', css:'merchant_jewel', role:'商贩'},
  fengshen:{name:'风神', short:'风神', css:'fengshen', role:'七大列强'},
  jianshen:{name:'剑神', short:'剑神', css:'jianshen', role:'七大列强'},
  wanshen:{name:'万神', short:'万神', css:'wanshen', role:'七大列强'},
  shengnu:{name:'圣女', short:'圣女', css:'shengnu', role:'七大列强'},
  moshen:{name:'魔神', short:'魔神', css:'moshen', role:'七大列强'},
  masha:{name:'玛莎', short:'玛莎', css:'masha', role:'公会接待'},
  kyle:{name:'凯尔', short:'凯尔', css:'kyle', role:'极光队长'},
  mage_aurora:{name:'极光女法师', short:'女法师', css:'mage_aurora', role:'银级冒险者'},
  axu:{name:'阿蓿', short:'阿蓿', css:'axu', role:'牧羊女孩'},
  jiqing:{name:'霁清', short:'霁清', css:'jiqing', role:'送信少年'},
  servant_a:{name:'侍从', short:'侍从', css:'servant_a', role:'公爵府侍从'},
};

// 已习得魔法（非「勇者之赐」技能）的展示信息
const MAGIC_SKILLS = {
  water_ball:{id:'water_ball', name:'水球术 Lv.1', desc:'凝聚一颗水球进行攻击。'},
  ice_crystal:{id:'ice_crystal', name:'冰晶术 Lv.1', desc:'凝聚冰晶进行攻击或塑形。'},
};

// 1x1 transparent SVG data URI for hidden/unloaded placeholder <img> nodes
const TRANSPARENT_IMG_SRC = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E";

// ========== MONOCHROME SVG ICON HELPER ==========
const UI_ICONS = {
  bed: '<path d="M2.5 13V6.5"/><path d="M2.5 10.5h13v2.5"/><path d="M15.5 10.5V8.5a1.5 1.5 0 00-1.5-1.5H8.5v3.5"/><circle cx="5.5" cy="8.2" r="1.2"/>',
  hall: '<path d="M2.5 6.5L9 3l6.5 3.5"/><line x1="3" y1="14.5" x2="15" y2="14.5"/><line x1="4.8" y1="7.5" x2="4.8" y2="14.5"/><line x1="9" y1="7.5" x2="9" y2="14.5"/><line x1="13.2" y1="7.5" x2="13.2" y2="14.5"/>',
  parlor: '<path d="M4 9V6.5A1.5 1.5 0 015.5 5h7A1.5 1.5 0 0114 6.5V9"/><path d="M2.5 9.5A1.5 1.5 0 014 8h10a1.5 1.5 0 011.5 1.5V13h-13V9.5z"/><line x1="4.5" y1="13" x2="4.5" y2="15"/><line x1="13.5" y1="13" x2="13.5" y2="15"/>',
  garden: '<circle cx="9" cy="7" r="2.6"/><path d="M9 9.6V15.5"/><path d="M9 12.2c-1.8 0-3-1-3-2.4 1.6 0 2.7.8 3 2.4z"/><path d="M9 13c1.8 0 3-1 3-2.4-1.6 0-2.7.8-3 2.4z"/>',
  book: '<path d="M4 3.2h9.5a1 1 0 011 1V14a1 1 0 01-1 1H4a1.2 1.2 0 01-1.2-1.2V4.4A1.2 1.2 0 014 3.2z"/><line x1="6.2" y1="3.2" x2="6.2" y2="15"/><line x1="8.4" y1="6.6" x2="12.2" y2="6.6"/><line x1="8.4" y1="9.4" x2="11.6" y2="9.4"/>',
  library: '<path d="M2.5 4.2C2.5 3.6 3.1 3 3.8 3H9v11.5H3.8a1.3 1.3 0 01-1.3-1.3V4.2z"/><path d="M15.5 4.2c0-.6-.6-1.2-1.3-1.2H9v11.5h5.2c.7 0 1.3-.6 1.3-1.3V4.2z"/>',
  dining: '<line x1="5.2" y1="3" x2="5.2" y2="15"/><path d="M3.6 3v3.2a1.6 1.6 0 003.2 0V3"/><path d="M12.5 3v12"/><path d="M12.5 3c1.6.6 2.2 2.4 2.2 4.6h-2.2"/>',
  kitchen: '<path d="M9 3.2c2 2.2 3.2 4.2 3.2 6.3a3.2 3.2 0 01-6.4 0c0-1.6.9-3.2 2.1-4.8.2 1 .8 1.6 1.4 1.8-.3-1.1-.4-2.1-.3-3.3z"/><line x1="4.5" y1="15" x2="13.5" y2="15"/>',
  sword: '<path d="M13.8 3.2l1 1-8.2 8.2-2.2.4.4-2.2 9-7.4z"/><path d="M4.2 3.2l-1 1 3.6 3.6M10.4 11.4l2.8 2.8 1-1-2.8-2.8"/>',
  blade: '<path d="M14.2 3.2l.6 2.6-7.6 7.6-2-2 7.6-7.6 1.4-.6z"/><line x1="4.2" y1="10.4" x2="7.6" y2="13.8"/><line x1="3.2" y1="14.8" x2="5.6" y2="12.4"/>',
  moon: '<path d="M13.8 11.5A5.5 5.5 0 016.5 4.2a5.8 5.8 0 107.3 7.3z"/>',
  chapel: '<path d="M9 2.5v3.2M7.4 4.1h3.2"/><path d="M4 15V9.2L9 5.7l5 3.5V15z"/><path d="M7.5 15v-3.2a1.5 1.5 0 013 0V15"/>',
  cellar: '<path d="M5.5 3h7l-.8 4.4a2.8 2.8 0 01-5.4 0L5.5 3z"/><line x1="9" y1="9.8" x2="9" y2="15"/><line x1="6.4" y1="15" x2="11.6" y2="15"/>',
  key: '<circle cx="6.2" cy="9" r="3"/><path d="M9.2 9H15.5"/><path d="M13.2 9v2.2M15.2 9v1.8"/>',
  town: '<path d="M2.5 9.2L6.5 5.5l4 3.7V15h-8V9.2z"/><path d="M10.5 10.2l2.8-2.5 2.4 2.3V15h-5.2"/>',
  market: '<path d="M4.2 6.8h9.6l-.8 7.8H5l-.8-7.8z"/><path d="M6.6 6.8V5.2a2.4 2.4 0 014.8 0v1.6"/>',
  beach: '<path d="M2.5 12.2c1.6-1.2 3.2-1.2 4.8 0s3.2 1.2 4.8 0 3.2-1.2 3.4-1"/><path d="M2.5 15c1.6-1.1 3.2-1.1 4.8 0s3.2 1.1 4.8 0 3.2-1.1 3.4-.9"/><circle cx="12.5" cy="6.2" r="2.2"/>',
  home: '<path d="M3 8.8L9 3.5l6 5.3"/><path d="M4.8 7.8V15h8.4V7.8"/><path d="M7.6 15v-3.6h2.8V15"/>',
  water: '<path d="M9 2.8C9 2.8 4.2 8.2 4.2 11a4.8 4.8 0 009.6 0C13.8 8.2 9 2.8 9 2.8z"/>',
  ice: '<line x1="9" y1="2.4" x2="9" y2="15.6"/><line x1="3.3" y1="5.7" x2="14.7" y2="12.3"/><line x1="14.7" y1="5.7" x2="3.3" y2="12.3"/><polyline points="7.2,4.1 9,5.6 10.8,4.1"/><polyline points="7.2,13.9 9,12.4 10.8,13.9"/>',
  ice_cube: '<polygon points="9,2.4 14.8,5.7 14.8,12.3 9,15.6 3.2,12.3 3.2,5.7"/><polyline points="3.2,5.7 9,9 14.8,5.7"/><line x1="9" y1="9" x2="9" y2="15.6"/>',
  cafe: '<path d="M3.5 7.2h8.6v3.6a3.4 3.4 0 01-3.4 3.4H6.9a3.4 3.4 0 01-3.4-3.4V7.2z"/><path d="M12.1 8.2h1.6a1.6 1.6 0 010 3.2h-1.6"/><path d="M6.2 4.6c0-.8.8-1 .8-1.8M9.2 4.6c0-.8.8-1 .8-1.8"/>',
  tower: '<polygon points="9,2.2 12,6 6,6"/><rect x="6.2" y="6" width="5.6" height="9.2"/><circle cx="9" cy="9.2" r="1.4"/><line x1="4.8" y1="15.2" x2="13.2" y2="15.2"/>',
  flower: '<circle cx="9" cy="9" r="2"/><circle cx="9" cy="4.8" r="1.7"/><circle cx="13" cy="7.6" r="1.7"/><circle cx="11.5" cy="12.3" r="1.7"/><circle cx="6.5" cy="12.3" r="1.7"/><circle cx="5" cy="7.6" r="1.7"/>',
  tree: '<circle cx="9" cy="7" r="4"/><line x1="9" y1="11" x2="9" y2="15.5"/><line x1="6.4" y1="15.5" x2="11.6" y2="15.5"/>',
  forest: '<polygon points="6.6,3.2 10.2,9.2 3,9.2"/><polygon points="6.6,7.4 10.6,13.2 2.6,13.2"/><line x1="6.6" y1="13.2" x2="6.6" y2="15.5"/><polygon points="12.2,5.2 15.2,11 9.2,11"/><line x1="12.2" y1="11" x2="12.2" y2="15.5"/>',
  road: '<line x1="6.6" y1="3" x2="3.2" y2="15"/><line x1="11.4" y1="3" x2="14.8" y2="15"/><line x1="9" y1="4.2" x2="9" y2="6.6"/><line x1="9" y1="8.8" x2="9" y2="11.2"/><line x1="9" y1="13.2" x2="9" y2="14.8"/>',
  dojo: '<path d="M2.5 7.4C5 6.8 7 5.2 9 3.2c2 2 4 3.6 6.5 4.2"/><line x1="4" y1="7.8" x2="14" y2="7.8"/><rect x="4.8" y="7.8" width="8.4" height="7"/><line x1="9" y1="7.8" x2="9" y2="14.8"/>',
  shield: '<path d="M9 2.6L14.5 5v4.3c0 3.4-2.3 5.7-5.5 6.8-3.2-1.1-5.5-3.4-5.5-6.8V5L9 2.6z"/><path d="M9 5.8v6.8M6.4 8.6h5.2"/>',
  mountain: '<polygon points="2.2,14.8 7.5,5.2 11.4,11.6 13.4,8.6 16,14.8"/><polyline points="5.6,8.6 7.5,9.6 9.2,8.2"/>',
  door: '<path d="M5 15V4.5A1.5 1.5 0 016.5 3h5A1.5 1.5 0 0113 4.5V15"/><line x1="3.5" y1="15" x2="14.5" y2="15"/><circle cx="10.8" cy="9.2" r="0.8" fill="currentColor" stroke="none"/>',
  baby: '<polygon points="9,2.8 10.6,7.2 15.2,9 10.6,10.8 9,15.2 7.4,10.8 2.8,9 7.4,7.2"/>',
  cookie: '<circle cx="9" cy="9" r="5.8"/><circle cx="7.2" cy="7.2" r="0.8" fill="currentColor" stroke="none"/><circle cx="11" cy="7.8" r="0.8" fill="currentColor" stroke="none"/><circle cx="8.4" cy="11.2" r="0.8" fill="currentColor" stroke="none"/><circle cx="11.4" cy="10.8" r="0.7" fill="currentColor" stroke="none"/>',
  gem: '<polygon points="9,2.6 14.6,7.2 9,15.4 3.4,7.2"/><line x1="3.4" y1="7.2" x2="14.6" y2="7.2"/><polyline points="6.6,7.2 9,2.6 11.4,7.2"/>',
  shell: '<path d="M9 14.8c-3.4 0-5.8-2.4-5.8-5.6 0-3.4 2.8-6 6-6 2.8 0 5.2 2.1 5.2 4.8 0 2.3-1.8 4-4 4-1.7 0-3-1.2-3-2.8 0-1.2.9-2.1 2-2.1"/>',
  ribbon: '<circle cx="9" cy="7.5" r="3.4"/><path d="M6.8 10.4L5.6 15.4 9 13.8l3.4 1.6-1.2-5"/>',
  spark: '<polygon points="9,2.2 11.2,6.8 15.8,9 11.2,11.2 9,15.8 6.8,11.2 2.2,9 6.8,6.8"/>',
};
const UI_ICON_ALIAS = {
  '🛏️':'bed', '🛏':'bed', '🏛️':'hall', '🏛':'hall', '🛋️':'parlor', '🛋':'parlor',
  '🌹':'garden', '📚':'book', '📖':'library', '🍽️':'dining', '🍽':'dining',
  '🍳':'kitchen', '⚔️':'sword', '⚔':'sword', '🗡️':'blade', '🗡':'blade',
  '🌙':'moon', '⛪':'chapel', '🍷':'cellar', '🗝️':'key', '🗝':'key',
  '🏘️':'town', '🏘':'town', '🛒':'market', '🏖️':'beach', '🏖':'beach',
  '🏠':'home', '💧':'water', '❄️':'ice', '❄':'ice', '🧊':'ice_cube',
  '🍮':'cafe', '🗼':'tower', '🌺':'flower', '🌳':'tree', '🌲':'forest',
  '🛤️':'road', '🛤':'road', '🏯':'dojo', '🛡️':'shield', '🛡':'shield',
  '🏔️':'mountain', '🏔':'mountain', '🚪':'door', '🍼':'baby', '👶':'baby',
  '🍪':'cookie', '💎':'gem', '🐚':'shell', '✦':'spark', '◇':'spark',
  cookie:'cookie', ebony_sword:'blade', aino_handkerchief:'ice', aino_academy_handkerchief:'ice',
  shell_pin:'shell', ice_pebble:'gem', ribbon:'ribbon',
};
function uiIco(name, size=14){
  const raw = String(name || '').trim();
  const key = UI_ICONS[raw] ? raw : (UI_ICON_ALIAS[raw] || 'spark');
  const body = UI_ICONS[key] || UI_ICONS.spark;
  const sz = Number(size) || 14;
  return `<svg class="ui-ico ui-ico-${key}" viewBox="0 0 18 18" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

// ========== LOCATIONS ==========
const LOCS = {
  // 公爵府
  nursery:{id:'nursery', name:'育婴室', icon:'bed', area:'公爵府', desc:'柔软的床铺与纱帐', bg:'bg-img-nursery bg-room', unlock:true, st:0, tags:['rest']},
  hallway:{id:'hallway', name:'长廊', icon:'hall', area:'公爵府', desc:'挂满祖先画像的走廊', bg:'bg-img-hallway bg-hall', unlock:true, st:1},
  parlor:{id:'parlor', name:'起居室', icon:'parlor', area:'公爵府', desc:'阳光与地毯的起居室', bg:'bg-img-parlor bg-hall', unlock:true, st:1, tags:['talk']},
  garden:{id:'garden', name:'花园', icon:'garden', area:'公爵府', desc:'修剪整齐的花圃', bg:'bg-img-garden bg-garden', unlock:true, st:1, tags:['train','egg']},
  study:{id:'study', name:'图书室', icon:'book', area:'公爵府', desc:'三千册藏书的图书馆', bg:'bg-img-study bg-study', unlock:false, st:1, tags:['study','egg']},
  dining:{id:'dining', name:'餐厅', icon:'dining', area:'公爵府', desc:'长桌与银质餐具', bg:'bg-img-dining bg-hall', unlock:true, st:1, tags:['talk']},
  kitchen:{id:'kitchen', name:'厨房', icon:'kitchen', area:'公爵府', desc:'香气与忙碌', bg:'bg-img-kitchen bg-room', unlock:false, st:1, tags:['egg']},
  training:{id:'training', name:'练武场', icon:'sword', area:'公爵府', desc:'木剑与沙地', bg:'bg-img-training bg-plain', unlock:false, st:1, tags:['train']},
  balcony:{id:'balcony', name:'露台', icon:'moon', area:'公爵府', desc:'可眺望庭院的露台', bg:'bg-img-balcony bg-night', unlock:false, st:1, tags:['egg']},
  chapel:{id:'chapel', name:'小礼拜堂', icon:'chapel', area:'公爵府', desc:'安静的家庭礼拜堂', bg:'bg-img-chapel bg-hall', unlock:false, st:1, tags:['egg']},
  cellar:{id:'cellar', name:'酒窖', icon:'cellar', area:'公爵府', desc:'阴凉的地下酒窖', bg:'bg-img-cellar bg-void', unlock:false, st:2, tags:['egg']},
  secret:{id:'secret', name:'密道入口', icon:'key', area:'公爵府', desc:'储藏室第三排砖', bg:'bg-img-manor-secret-passage-night bg-night', unlock:false, st:1, tags:['egg']},
  // 外部
  town:{id:'town', name:'利维莫尔镇', icon:'town', area:'领地', desc:'公爵领地的小镇', bg:'bg-img-town bg-town', unlock:false, st:3},
  market:{id:'market', name:'材料市场', icon:'market', area:'王都', desc:'王都中央材料市场（与公爵小镇不互通，从学院出发）', bg:'bg-img-town bg-town', unlock:false, st:4, tags:['egg']},
  beach:{id:'beach', name:'海滨别墅', icon:'beach', area:'领地', desc:'家族的海滨别墅', bg:'bg-img-beach bg-beach', unlock:false, st:2, tags:['talk']},
  ownroom:{id:'ownroom', name:'自己的房间', icon:'bed', area:'公爵府', desc:'属于自己的房间', bg:'bg-img-ownroom bg-room', unlock:false, st:0, tags:['rest']},
  // 学院
  dorm:{id:'dorm', name:'东区宿舍', icon:'home', area:'魔法大学', desc:'312号房间', bg:'bg-img-dorm bg-room', unlock:false, st:0, tags:['rest']},
  water_class:{id:'water_class', name:'水系教室', icon:'water', area:'魔法大学', desc:'安娜·贝尔导师的教室', bg:'bg-img-classroom bg-school', unlock:false, st:1},
  ice_class:{id:'ice_class', name:'冰系教室', icon:'ice', area:'魔法大学', desc:'只有八个座位的小教室', bg:'bg-img-ice-classroom bg-school', unlock:false, st:1, tags:['train','egg']},
  library:{id:'library', name:'学院图书馆', icon:'library', area:'魔法大学', desc:'靠墙双人桌是据点', bg:'bg-img-library bg-study', unlock:false, st:1, tags:['study']},
  cafeteria:{id:'cafeteria', name:'食堂', icon:'cafe', area:'魔法大学', desc:'布丁圣地', bg:'bg-img-cafeteria bg-hall', unlock:false, st:1, tags:['talk']},
  clocktower:{id:'clocktower', name:'钟塔顶层', icon:'tower', area:'魔法大学', desc:'风很大的安静角落', bg:'bg-img-clocktower bg-school', unlock:false, st:2, tags:['egg','study']},
  flowerhouse:{id:'flowerhouse', name:'校园花坊', icon:'flower', area:'魔法大学', desc:'温室与北极铃兰', bg:'bg-img-flowerhouse bg-garden', unlock:false, st:1, tags:['egg']},
  training_field:{id:'training_field', name:'训练场', icon:'blade', area:'魔法大学', desc:'砂地与木桩', bg:'bg-img-training bg-plain', unlock:false, st:1, tags:['train']},
  memorial:{id:'memorial', name:'纪念林', icon:'tree', area:'魔法大学', desc:'毕业生种下的树', bg:'bg-img-memorial bg-garden', unlock:false, st:2, tags:['egg']},
  auditorium:{id:'auditorium', name:'礼堂', icon:'hall', area:'魔法大学', desc:'大礼堂，开学典礼与欢迎仪式在此举行', bg:'bg-img-auditorium bg-hall', unlock:false, st:1, tags:['talk']},
  // 旅途
  road:{id:'road', name:'官道', icon:'road', area:'旅途', desc:'通往远方的路', bg:'bg-img-plain bg-plain', unlock:false, st:2},
  jikan:{id:'jikan', name:'霁馆', icon:'dojo', area:'澄岚镇', desc:'冷清却温暖的剑馆', bg:'bg-img-jikan bg-room', unlock:false, st:0, tags:['rest','train']},
  chenglan_guild:{id:'chenglan_guild', name:'澄岚公会', icon:'shield', area:'澄岚镇', desc:'冒险者公会·澄岚支部', bg:'bg-img-chenglan-guild bg-town', unlock:false, st:1},
  northforest:{id:'northforest', name:'北林', icon:'forest', area:'澄岚镇', desc:'魔物出没的林地', bg:'bg-img-north-forest bg-forest', unlock:false, st:3, tags:['train']},
  ice_canyon:{id:'ice_canyon', name:'冰封峡谷', icon:'mountain', area:'赫兰', desc:'赫兰北境前线防线', bg:'bg-img-ice-canyon bg-snow', unlock:false, st:2, tags:['rest','train']},
};


// ========== ROOM EXITS (clickable hotspots) ==========
// pos: percent x,y on stage
const EXITS = {
  nursery:[
    // 婴儿默认只能待在育婴室；特殊出口由 renderHotspots 注入「闹着要出去」
    {to:'hallway', label:'门 · 长廊', icon:'door', x:88, y:44, st:1, needAge:1},
    {to:'parlor', label:'去起居室', icon:'parlor', x:86, y:62, st:1, needAge:1},
  ],
  ownroom:[
    {to:'hallway', label:'长廊', icon:'door', x:88, y:44, st:0},
    {to:'parlor', label:'起居室', icon:'parlor', x:86, y:62, st:0},
  ],
  hallway:[
    {to:'nursery', label:'育婴室', icon:'bed', x:12, y:34, st:0},
    {to:'ownroom', label:'自己的房间', icon:'bed', x:12, y:34, st:0},
    {to:'parlor', label:'起居室', icon:'parlor', x:14, y:50, st:0},
    {to:'dining', label:'餐厅', icon:'dining', x:88, y:44, st:1},
    {to:'garden', label:'花园', icon:'garden', x:50, y:18, st:1},
    {to:'study', label:'图书室', icon:'book', x:26, y:20, st:1, needAge:1},
    {to:'kitchen', label:'厨房', icon:'kitchen', x:86, y:60, st:1, needAge:2},
    {to:'balcony', label:'露台', icon:'moon', x:86, y:24, st:1, needAge:2},
    {to:'training', label:'练武场', icon:'sword', x:12, y:64, st:1, needAge:1},
    {to:'chapel', label:'小礼拜堂', icon:'chapel', x:36, y:66, st:1, needAge:4},
    {to:'cellar', label:'酒窖', icon:'cellar', x:66, y:66, st:2, needAge:6},
  ],
  parlor:[
    {to:'hallway', label:'长廊', icon:'door', x:12, y:44, st:0},
    {to:'dining', label:'餐厅', icon:'dining', x:88, y:44, st:0},
    {to:'garden', label:'花园', icon:'garden', x:50, y:18, st:1},
    {to:'nursery', label:'育婴室', icon:'bed', x:14, y:64, st:0},
    {to:'ownroom', label:'自己的房间', icon:'bed', x:14, y:64, st:0, needAge:8},
  ],
  garden:[
    {to:'hallway', label:'回府 · 长廊', icon:'hall', x:14, y:64, st:0},
    {to:'parlor', label:'起居室', icon:'parlor', x:12, y:46, st:0},
    {to:'dining', label:'餐厅侧门', icon:'dining', x:86, y:64, st:0},
    {to:'training', label:'练武场', icon:'sword', x:88, y:46, st:1, needAge:1},
    {to:'town', label:'出府 · 小镇', icon:'town', x:50, y:17, st:3, needAge:4},
  ],
  study:[
    {to:'hallway', label:'长廊', icon:'door', x:12, y:46, st:0},
    {to:'balcony', label:'露台', icon:'moon', x:88, y:26, st:0, needAge:2},
  ],
  dining:[
    {to:'hallway', label:'长廊', icon:'door', x:12, y:46, st:0},
    {to:'parlor', label:'起居室', icon:'parlor', x:14, y:64, st:0},
    {to:'kitchen', label:'厨房', icon:'kitchen', x:88, y:48, st:0, needAge:2},
  ],
  kitchen:[
    {to:'dining', label:'餐厅', icon:'dining', x:12, y:46, st:0},
    {to:'hallway', label:'长廊', icon:'door', x:14, y:64, st:0},
    {to:'cellar', label:'酒窖', icon:'cellar', x:88, y:56, st:1, needAge:6},
  ],
  training:[
    {to:'garden', label:'花园', icon:'garden', x:50, y:18, st:0},
    {to:'hallway', label:'长廊', icon:'door', x:12, y:58, st:0},
  ],
  balcony:[
    {to:'hallway', label:'长廊', icon:'door', x:12, y:54, st:0},
    {to:'study', label:'图书室', icon:'book', x:88, y:46, st:0, needAge:1},
  ],
  chapel:[
    {to:'hallway', label:'长廊', icon:'door', x:14, y:62, st:0},
  ],
  cellar:[
    {to:'kitchen', label:'厨房', icon:'kitchen', x:50, y:19, st:0},
    {to:'hallway', label:'长廊', icon:'door', x:12, y:48, st:1},
    {to:'secret', label:'松动的砖墙…', icon:'key', x:86, y:58, st:1, needFlag:'can_secret'},
  ],
  secret:[
    {to:'cellar', label:'退回酒窖', icon:'cellar', x:50, y:22, st:0},
  ],
  town:[
    {to:'garden', label:'回公爵府', icon:'garden', x:14, y:60, st:2},
    // 材料市场与公爵小镇不互通，需从王都单独进入
    {to:'beach', label:'海滨方向', icon:'beach', x:50, y:18, st:3, needAge:8},
  ],
  market:[
    // 材料市场不与公爵小镇互通，从学院/王都进入后只能回学院
    {to:'dorm', label:'回学院宿舍', icon:'home', x:14, y:54, st:1},
  ],
  beach:[
    {to:'town', label:'回小镇', icon:'town', x:14, y:62, st:2},
  ],
  dorm:[
    {to:'cafeteria', label:'食堂', icon:'cafe', x:88, y:36, st:1},
    {to:'library', label:'图书馆', icon:'library', x:12, y:34, st:1},
    {to:'water_class', label:'水系教室', icon:'water', x:88, y:54, st:1},
    {to:'training_field', label:'训练场', icon:'blade', x:12, y:54, st:1},
    {to:'auditorium', label:'礼堂', icon:'hall', x:50, y:18, st:1},
    {to:'market', label:'材料市场', icon:'market', x:86, y:66, st:2, needPhase:'academy'},
  ],
  water_class:[
    {to:'dorm', label:'宿舍', icon:'home', x:12, y:46, st:1},
    {to:'ice_class', label:'冰系教室', icon:'ice', x:88, y:36, st:1},
    {to:'cafeteria', label:'食堂', icon:'cafe', x:14, y:64, st:1},
    {to:'library', label:'图书馆', icon:'library', x:50, y:18, st:1},
    {to:'training_field', label:'训练场', icon:'blade', x:88, y:62, st:1},
  ],
  ice_class:[
    {to:'water_class', label:'水系教室', icon:'water', x:12, y:46, st:0},
    {to:'flowerhouse', label:'花坊', icon:'flower', x:88, y:42, st:1},
    {to:'library', label:'图书馆', icon:'library', x:14, y:64, st:1},
  ],
  library:[
    {to:'dorm', label:'宿舍', icon:'home', x:12, y:54, st:1},
    {to:'clocktower', label:'钟塔', icon:'tower', x:88, y:26, st:2},
    {to:'cafeteria', label:'食堂', icon:'cafe', x:86, y:62, st:1},
  ],
  cafeteria:[
    {to:'dorm', label:'宿舍', icon:'home', x:12, y:46, st:1},
    {to:'library', label:'图书馆', icon:'library', x:50, y:18, st:1},
    {to:'training_field', label:'训练场', icon:'blade', x:88, y:54, st:1},
  ],
  clocktower:[
    {to:'library', label:'下楼 · 图书馆', icon:'library', x:14, y:62, st:1},
  ],
  flowerhouse:[
    {to:'ice_class', label:'冰系教室', icon:'ice', x:12, y:46, st:0},
    {to:'memorial', label:'纪念林', icon:'tree', x:88, y:38, st:1},
  ],
  training_field:[
    {to:'cafeteria', label:'食堂', icon:'cafe', x:14, y:62, st:1},
    {to:'dorm', label:'宿舍', icon:'home', x:86, y:62, st:1},
    {to:'memorial', label:'纪念林', icon:'tree', x:50, y:18, st:1},
  ],
  memorial:[
    {to:'training_field', label:'训练场', icon:'blade', x:14, y:62, st:1},
    {to:'flowerhouse', label:'花坊', icon:'flower', x:12, y:38, st:1},
    {to:'library', label:'图书馆', icon:'library', x:88, y:52, st:1},
  ],
  auditorium:[
    {to:'dorm', label:'宿舍', icon:'home', x:12, y:52, st:1},
    {to:'cafeteria', label:'食堂', icon:'cafe', x:88, y:52, st:1},
    {to:'water_class', label:'水系教室', icon:'water', x:14, y:66, st:1},
  ],
  road:[
    {to:'jikan', label:'澄岚 · 霁馆', icon:'dojo', x:84, y:44, st:2},
    {to:'northforest', label:'北林', icon:'forest', x:16, y:32, st:2},
    {to:'ice_canyon', label:'赫兰 · 冰封峡谷', icon:'mountain', x:50, y:18, st:2, needFlag:'ch_distant_wind_1'},
  ],
  jikan:[
    {to:'chenglan_guild', label:'澄岚公会', icon:'shield', x:12, y:42, st:1},
    {to:'northforest', label:'北林', icon:'forest', x:88, y:36, st:2},
    {to:'road', label:'官道', icon:'road', x:13, y:62, st:1},
  ],
  chenglan_guild:[
    {to:'jikan', label:'回霁馆', icon:'dojo', x:14, y:62, st:1},
    {to:'northforest', label:'出镇 · 北林', icon:'forest', x:88, y:26, st:2},
  ],
  northforest:[
    {to:'jikan', label:'回霁馆', icon:'dojo', x:14, y:62, st:2},
  ],
  ice_canyon:[
    {to:'road', label:'南返官道', icon:'road', x:14, y:62, st:2},
  ],
};

// ========== SKILLS / PICKS ==========
const ALL_PICKS = {
  // 初级
  virtual_duel:{id:'virtual_duel', name:'虚拟决斗', tier:0, tag:'赋技能·特殊',
    desc:'可在梦中进行虚拟决斗。需对挑战对象了解度≥90%。胜利可获对方技能（赋级/简版取决于难度）。同一人不同时间段限一次。'},
  ice_sense:{id:'ice_sense', name:'寒息感知', tier:0, tag:'赋技能·被动',
    desc:'大幅提升对温度变化的感知。可感知30米内热源，对火系预判小幅提升。'},
  water_veil:{id:'water_veil', name:'水之帷幕', tier:0, tag:'赋魔法',
    desc:'凝聚水膜防御，可挡低级魔法与物理攻击。消耗中等。'},
  quiet_mind:{id:'quiet_mind', name:'静心', tier:0, tag:'赋技能·被动',
    desc:'冥想效率翻倍，每日首次休息额外回复体力。'},
  baby_talk:{id:'baby_talk', name:'天籁初声', tier:0, tag:'赋技能·特殊',
    desc:'（婴儿期限定）说出的话更容易被家人理解并提升好感。长大后转化为「真诚之言」。'},
  mana_sip:{id:'mana_sip', name:'魔力小啜', tier:0, tag:'赋技能·被动',
    desc:'普通饮食也可微量回复魔力值。'},
  silk_thread:{id:'silk_thread', name:'千缕银丝', tier:0, tag:'赋魔法',
    desc:'操纵极细冰丝进行束缚或侦察。受火克制。'},
  // 中级
  ice_palace:{id:'ice_palace', name:'冰晶宫殿', tier:1, tag:'赋技能·特殊',
    desc:'在意识中构建冰晶宫殿，可将亲眼所见场景永久冻结保存。可进入已保存记忆以旁观视角审视（时停，每天至多1小时）。每天至多冻结5次。'},
  multi_cast:{id:'multi_cast', name:'二重咏唱', tier:1, tag:'赋技能',
    desc:'可同时维持两个低阶魔法。'},
  frost_armor:{id:'frost_armor', name:'霜铠', tier:1, tag:'赋魔法',
    desc:'体表凝霜甲，提升物抗与法抗。'},
  deep_read:{id:'deep_read', name:'深读', tier:1, tag:'赋技能·被动',
    desc:'阅读与学习效率提升，了解度获取加快。'},
  mirror_ice:{id:'mirror_ice', name:'镜冰', tier:1, tag:'赋魔法',
    desc:'制造冰镜反射低阶光系/火系攻击。'},
  wind_step_s:{id:'wind_step_s', name:'残影步（简）', tier:1, tag:'赋剑技·简',
    desc:'短距离残影移动。冷却60秒。'},
  heal_touch:{id:'heal_touch', name:'温手', tier:1, tag:'赋技能',
    desc:'以体温与微量魔力加速浅表伤口愈合（需直接接触）。'},
  // 高级
  mana_cycle:{id:'mana_cycle', name:'魔战循环', tier:2, tag:'赋技能·被动',
    desc:'①攻击造成伤害后回复等量魔力值（不超过上限）。②魔法伤害额外增加：原伤害×(该魔法消耗÷总魔力值)。'},
  domain_frost:{id:'domain_frost', name:'霜域', tier:2, tag:'赋魔法',
    desc:'展开低温领域，范围内敌人移速下降，己方冰系强化。'},
  perfect_cast:{id:'perfect_cast', name:'无咏唱具现', tier:2, tag:'赋技能·被动',
    desc:'中级及以下冰/水魔法可无咏唱释放。'},
  fate_eye:{id:'fate_eye', name:'因果薄片', tier:2, tag:'赋技能·特殊',
    desc:'每天一次，可隐约感知某选择的短期后果倾向。'},
  sword_mana:{id:'sword_mana', name:'魔剑同化', tier:2, tag:'赋剑技',
    desc:'将魔力附着于剑身，物理攻击附带魔法伤害。'},
  memory_link:{id:'memory_link', name:'记忆连丝', tier:2, tag:'赋技能',
    desc:'与了解度≥70%的对象短时共享一段冻结记忆。'},
  zero_field:{id:'zero_field', name:'绝对零度逼近', tier:2, tag:'赋魔法·危险',
    desc:'极致降温。威力巨大但消耗极高，有自伤风险。'},
};

// 决斗奖励池
const DUEL_REWARDS = {
  beatrice_11:{id:'temp_sense', name:'温度感知', desc:'对周围温度变化感知大幅提升，可感知30米热源。'},
  alice_9:{id:'wind_afterimage', name:'风行残像', desc:'利用气流折射留下残影1.5秒，移速短暂+30%。消耗少量魔力，冷却60秒。'},
  noelle_14:{id:'mana_calc', name:'魔力精算', desc:'施法时自动优化魔力路径，减少约10%-15%魔力值消耗。'},
  aino_cur:{id:'root_ice', name:'生根之冰', desc:'冰墙/冰盾可从地面生根，结构大幅强化。'},
  claude_cur:{id:'noble_bearing', name:'公爵气度', desc:'交涉与威慑类检定小幅提升。'},
  sophia_cur:{id:'lullaby', name:'摇篮曲', desc:'休息时额外回复魔力值与好感。'},
};

// ========== TASKS & ACHIEVEMENTS ==========
const TASKS = [
  {id:'first_word', name:'第一声', desc:'说出人生中的第一个词', exp:50, auto:true},
  {id:'mana_sense', name:'魔力初感', desc:'首次成功感知并引导魔力', exp:100, auto:true},
  {id:'first_friend', name:'异邦之友', desc:'与一位来自其他国家的同龄人成为朋友', exp:150},
  {id:'ice_hits', name:'冰上之战', desc:'在实战中命中一位冰系魔法使三次', exp:300, prog:0, max:3},
  {id:'taste_foreign', name:'异国之味', desc:'品尝一道从未接触过的异国料理', exp:80},
  {id:'clock_tower', name:'校园探索·钟塔', desc:'前往学院钟塔顶层，记录景观', exp:200},
  {id:'market_walk', name:'王都漫步', desc:'前往王都中央材料市场', exp:120},
  {id:'lost_child', name:'迷途的旅人', desc:'帮助一位走失的孩子找到家人', exp:200},
  {id:'plant_tree', name:'并肩的树', desc:'与姐姐妹妹共同种下一棵树', exp:250},
  {id:'survive_night', name:'活下去', desc:'在逃亡的第一夜存活', exp:500},
];

const ACH = [
  {id:'born_again', name:'第二次出生', desc:'以婴儿之身睁开双眼', reward:'经验×10'},
  {id:'three_sisters', name:'三姐妹', desc:'与姐姐、妹妹组成三姐妹', reward:'了解度获取+5%'},
  {id:'lazy_genius', name:'怠惰的天才', desc:'在发呆中领悟魔力', reward:'静心相关'},
  {id:'potion_god', name:'药神的小瓶', desc:'收到药神赠礼', reward:'图鉴解锁·药神'},
  {id:'virtual_first', name:'梦中初胜', desc:'赢得第一场虚拟决斗', reward:'经验×50'},
  {id:'ice_palace_on', name:'冰中宫殿', desc:'构建冰晶宫殿', reward:'记忆格+3'},
  {id:'micro_service', name:'微服翻车', desc:'三姐妹微服出行并震惊全城', reward:'金币？？？'},
  {id:'shell_gift', name:'月虹螺之约', desc:'完成海滨的贝壳饰品', reward:'永久纪念'},
  {id:'egg_garden', name:'花园密语', desc:'在花园发现隐秘旧痕', reward:'小礼物'},
  {id:'egg_cellar', name:'酒窖低语', desc:'在酒窖发现初代公爵的留言', reward:'尘封旧闻'},
  {id:'egg_clock', name:'钟塔野猫', desc:'在钟塔投喂野猫', reward:'诺艾儿好感'},
  {id:'black_hair', name:'墨色之名', desc:'以眷寒渔之名踏上旅途', reward:'身份切换'},
  {id:'sword_begin', name:'竹剑初握', desc:'在霁馆开始学剑', reward:'攻击成长开启'},
  {id:'birthday_15', name:'十五岁的饼', desc:'在异乡过生日', reward:'深绿色发带'},
  {id:'glow_sheep_night', name:'星河牧羊', desc:'在春夜原野与萤尾羊群一同奔跑', reward:'经验×1'},
  {id:'frost_reunion', name:'雪后松林', desc:'在冰封峡谷与故人并肩御敌', reward:'雪花手帕'},
  {id:'mana_calc', name:'分毫不差', desc:'在虚拟决斗中战胜十四岁的诺艾儿', reward:'被动·魔力精算'},
  {id:'hulan_vanguard', name:'风雪猎场', desc:'在赫兰冰封峡谷协防战中守住防线并击溃领主', reward:'北境战功'},
];

// ========== STATE ==========
function baseState(){
  return {
    name:'希尔维亚·维斯特利亚', alias:null,
    ageY:0, ageD:0, year:0, month:SYLVIA_BIRTH_MONTH, day:SYLVIA_BIRTH_DAY, tod:1, season:3,
    hp:8, mhp:8, mp:12, mmp:12, st:5, mst:5,
    atk:1, mag:4, pdef:0, mdef:0,
    lv:1, exp:0, next:100,
    tier:0, // 0无 1初级...
    economy:WalletEconomy.createState(),
    affinity:['ice','water'],
    skills:[], // learned pick ids + magic
    magic:{}, // id -> lv
    inv:[], // {id,name,icon,desc}
    flags:{},
    love:{}, // charId -> 0-5
    know:{}, // charId -> 0-100
    tasks:{}, // id -> {done,prog}
    ach:{},
    loc:'nursery',
    phase:'prologue', // prologue | childhood | youth | academy | journey | finale
    dayCount:0,
    deaths:0,
    memories:[], // ice palace
    duelWins:[],
    picksDone:[], // tier indexes already used
    eggs:[],
    log:[],
    freeRoam:false,
    storyGateVersion: 3,
    storyPending: [], // 已到期但尚未完整播放的剧情；刷新/读档后自动恢复
    seasonFlavorPending: false, // 本次季度风物等待剧情结束后显示
    lastSafe:'nursery',
    // 养成四维（火山的女儿式）0-100
    stats:{ body:5, mind:15, mana:10, charm:8 },
    courses:{}, // id -> {lv, exp}
    skillsLearned:[],
    // season 0春1夏2秋3冬
    restThisSeason: 0,
    sickUntil: 0,
    seasonChars: {}, // season -> {char: loc}
    seasonCharsMeta: null,
    leisure: 75,
    mood: 75,
    leisureHistory: [],
    deskCharms: [],
    diaryHistory: [],
    cozyBag: {},
    giftedSeason: {},
    mailboxRead: {},
    seasonLedger: null,
    lastAction: '',
    equippedStaff: 'none',
    equippedRelics: [],
    relicsUnlocked: {},
    selectedBondAssist: null,
    seasonalBoard: null,
    encounterHistory: {},
    causal: (typeof BranchingDirector !== 'undefined' && BranchingDirector.createDefaultCausal)
      ? BranchingDirector.createDefaultCausal()
      : {
          version: 1,
          axes: {
            alice: { independence: 0, obsession: 0 },
            noelle: { partnership: 0, guarded_pride: 0 },
            charlotte: { candor: 0, rivalry: 0 },
            aino: { kinship: 0, austere_mentor: 0 },
            jilan: { hearth: 0, wanderlust: 0 }
          },
          clues: {
            bayi_banquet_leak: false,
            belmont_troop_shift: false,
            polar_lily_bond: false,
            wind_god_echo: false
          },
          echoes: [],
          vignettesDone: {},
          payoffsTriggered: {}
        },
  };
}
var S = baseState();
var B = null; // battle
var sceneQueue = [];
var storyChain = null; // 剧情链：runSceneQueue 顺序播放的剩余场景
var typing = false, typeTimer = null, fullText = '', textIdx = 0;
var currentScene = null;
var roamDialogActive = false;
var pendingPicks = null;
function readCodexRawFromStorage(){
  const sa = getStorageAdapter();
  try {
    const parsed = (sa && typeof sa.getJSON === 'function')
      ? sa.getJSON(CODEX_KEY, null)
      : JSON.parse(localStorage.getItem(CODEX_KEY) || 'null');
    if(parsed && typeof parsed === 'object' && !Array.isArray(parsed)){
      return Object.assign({ endings: [], chars: [], eggs: 0 }, parsed);
    }
  } catch(e){}
  return { endings: [], chars: [], eggs: 0 };
}
let codex = readCodexRawFromStorage();

// ========== UTILS ==========
var $ = id => document.getElementById(id);
const HUD_DRAWER_CLOSING_OVERLAYS = new Set([
  'battle-screen', 'arena-overlay', 'panel', 'map-overlay',
  'stats-overlay', 'codex', 'pick-screen', 'ending-screen', 'help-screen',
]);
function show(el,on=true){
  if(typeof el==='string') el=$(el);
  if(!el) return;
  if(on && el.id && HUD_DRAWER_CLOSING_OVERLAYS.has(el.id)){
    if(typeof closeHudMoreDrawer === 'function') closeHudMoreDrawer();
  }
  const wasHidden = el.classList.contains('hidden');
  el.classList.toggle('hidden', !on);
  if(el.id === 'pick-screen' && !on && !wasHidden){
    if(typeof restoreBgAfterPick === 'function') restoreBgAfterPick();
  }
}

/* 底部 UI 高度由实际布局决定；只记录可见高度，剧情模式沿用固定 131px 对话框。 */
function syncActionBarHeight(){
  const bar=$('action-bar'), screen=$('game-screen');
  if(!bar || !screen) return 0;
  const h=Math.round(bar.getBoundingClientRect().height);
  if(h>0){
    screen.style.setProperty('--abh', h+'px');
    if(document.documentElement) document.documentElement.style.setProperty('--ab-h', h+'px');
  }
  return h;
}
function bindActionBarHeight(){
  const bar=$('action-bar');
  if(!bar) return;
  syncActionBarHeight();
  if(window.ResizeObserver){
    const observer=new window.ResizeObserver(syncActionBarHeight);
    observer.observe(bar);
    window.__actionBarHeightObserver=observer;
  } else {
    window.addEventListener('resize', syncActionBarHeight);
  }
}
bindActionBarHeight();

const HUD_CHIP_LABELS = {
  'btn-ai-drawer': '交谈',
  'btn-causal-quick': '星盘',
  'btn-arena': '演武',
  'btn-stats': '四维',
  'btn-panel': '面板',
  'btn-saveload': '档案',
  'btn-chapters': '章节',
  'btn-ui': '沉浸',
  'btn-mute': '音量',
  'btn-title': '标题',
  'btn-hud-more': '更多',
};
function syncHudChipLabels(){
  if(typeof document === 'undefined') return;
  const hr = document.querySelector('#hud .hud-right');
  if(!hr) return;
  Object.keys(HUD_CHIP_LABELS).forEach(id => {
    const btn = $(id);
    if(!btn) return;
    const lbl = HUD_CHIP_LABELS[id];
    if(id !== 'btn-mute') btn.setAttribute('aria-label', lbl);
    if(!btn.querySelector('.chip-lbl')){
      const sp = document.createElement('span');
      sp.className = 'chip-lbl';
      sp.textContent = lbl;
      btn.appendChild(sp);
    }
  });
}

function closeHudMoreDrawer(){
  const hr = typeof document !== 'undefined' ? document.querySelector('#hud .hud-right') : null;
  if(hr && (hr.classList.contains('more-open') || hr.classList.contains('is-open') || hr.hasAttribute('data-hud-drawer'))){
    hr.classList.remove('more-open', 'is-open');
    hr.removeAttribute('data-hud-drawer');
    const bm = $('btn-hud-more');
    if(bm){
      bm.setAttribute('aria-expanded', 'false');
      bm.setAttribute('aria-label', '更多');
      const lbl = bm.querySelector('.chip-lbl');
      if(lbl) lbl.textContent = '更多';
    }
    return true;
  }
  return false;
}
function stripLeadingEmojis(str){
  const raw = String(str || '');
  try {
    const cleaned = raw.replace(/^(?:[\p{Extended_Pictographic}\uFE0F\u200D]+\s*)+/u, '').trim();
    return cleaned || raw;
  } catch(e){
    return raw;
  }
}
function toast(msg, ms=2200){ const t=$('toast'); if(!t) return; t.textContent=msg; show(t,1); clearTimeout(t._t); t._t=setTimeout(()=>show(t,0),ms); }
function sysPopup(title, body){
  const p=$('sys-popup');
  if(!p) return;
  closeHudMoreDrawer();
  const cleanTitle = stripLeadingEmojis(title);
  const prismCrest = `<svg class="sp-crest" viewBox="0 0 28 28" width="22" height="22" fill="none" aria-hidden="true"><polygon points="14,2 25,14 14,26 3,14" stroke="currentColor" stroke-width="1.6" fill="rgba(255,255,255,0.14)"/><polygon points="14,7.5 20.5,14 14,20.5 7.5,14" stroke="#BAE6FD" stroke-width="1.15"/><circle cx="14" cy="14" r="2.2" fill="#FFFFFF"/></svg>`;
  const spCodeText = flag('named') ? '维斯特利亚 · 冰晶典录' : '系统提示 · 初始登记';
  p.innerHTML=`<div class="sp-card"><div class="sp-head"><div class="sp-head-row">${prismCrest}<h3>${cleanTitle}</h3></div><div class="sp-head-actions"><span class="sp-code" aria-hidden="true">${spCodeText}</span><button type="button" class="modal-close-x" aria-label="关闭弹窗">×</button></div></div><div class="sp-rule"></div><div class="sp-body">${body}</div><button type="button" class="sp-close">确认</button></div>`;
  show(p,1); sfx('modal_open');
  const closePop = ()=>{ show(p,0); sfx('modal_close'); };
  // 仅点遮罩背板、右上角 × 或「确认」按钮关闭，滚动或选中正文时不误关
  p.onclick=(e)=>{
    if(!e || e.target === p || (e.target && e.target.closest && (e.target.closest('.modal-close-x') || e.target.closest('.sp-close')))){
      closePop();
    }
  };
  if(typeof ensureStatusPanelDelegation === 'function') ensureStatusPanelDelegation(p);
}
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function hasSkill(id){ return S.skills.includes(id); }
function addSkill(id){ if(!S.skills.includes(id)) S.skills.push(id); }
function flag(k,v){ if(arguments.length<2) return S.flags[k]; S.flags[k]=v; return v; }
function love(id, d){ S.love[id]=(S.love[id]||0)+d; S.love[id]=clamp(S.love[id],0,5); if(d>0){ sfx('heart'); toast(`${CHARS[id]?.short||id} 好感 ${d>0?'+':''}${d}`); } }
function know(id, d){ S.know[id]=clamp((S.know[id]||0)+d,0,100); }
function doneTask(id){
  const t = TASKS.find(x=>x.id===id); if(!t) return;
  if(S.tasks[id]?.done) return;
  S.tasks[id]={done:true, prog:t.max||1};
  addExp(t.exp||0);
  sysPopup('任务完成', `「${t.name}」<br>奖励：经验值 ×${t.exp}`);
  sfx('ok');
}
function ach(id){
  if(S.ach[id]) return;
  const a = ACH.find(x=>x.id===id); if(!a) return;
  S.ach[id]=true; codex.eggs = Object.keys(S.ach).length;
  saveCodex(); sfx('egg');
  toast(`成就达成：${a.name}（${a.reward}）`);
}
// 经验入账：升级所需 = Lv×100，暗藏等级偏离系数；每 15 级一个等阶，瓶颈级需突破（见 js/growth-system.js）
function addExp(n, opts){
  n = Number(n) || 0;
  if(n<=0) return 0;
  if(typeof Growth === 'undefined'){ S.exp = Math.floor((S.exp||0) + n); updateHUD(); return n; }
  const lvBefore = S.lv;
  const res = Growth.gainExp(S, n, !!(opts && opts.raw));
  checkTierUp(opts, lvBefore);
  updateHUD();
  return res.gained;
}
// 等阶突破：等级到达瓶颈且年龄满足原著节点时自动突破，积存经验一并结算
function checkTierUp(opts, lvBefore = S.lv){
  if(typeof Growth === 'undefined') return [];
  const lvBeforeBreakthrough = S.lv;
  const done = Growth.tryBreakthrough(S);
  const leveled = S.lv > lvBefore;
  const bottleneckKey = 'raising_bottleneck_lv_' + S.lv;
  const newBottleneck = Growth.isBottlenecked(S) && !flag(bottleneckKey);
  if(newBottleneck) flag(bottleneckKey, true);

  const notify = opts?.growthFeedback ? show=>opts.growthFeedback.push(show) : show=>show();
  if(leveled || (done.length && !opts?.silent)) notify(()=>sfx('level'));
  if(!opts?.silent){
    let message;
    if(newBottleneck) message = `已达 Lv.${S.lv} 瓶颈：经验会继续积存，突破至${TIERS[(S.tier||0)+1]||'下一阶'}后一并结算`;
    else if(done.length) message = `突破！晋升${TIERS[S.tier] || ''}${S.lv > lvBeforeBreakthrough ? ` · Lv.${S.lv}` : ''}`;
    else if(leveled) message = `升级！Lv.${S.lv}`;
    if(message) notify(()=>toast(message));
  }
  return done;
}
// 季度成长：年龄带来的四维自然成长 + 本季历练经验（均受偏离系数影响）
function growthSeasonTick(growth){
  if(typeof Growth === 'undefined') return;
  Growth.applyDims(S, Growth.naturalSeasonGains(S));
  const g = Growth.seasonExpGrant(S);
  if(g > 0) addExp(g, { ...growth, silent: true });
  else checkTierUp(growth);
  Growth.recompute(S);
}
const STACKABLE_ITEM_IDS = { cookie: 1 };
function notifyWalletSlotsChanged(previous){
  if(WalletEconomy.slotsUsed() !== previous) document.dispatchEvent(new CustomEvent('wallet:change'));
}
function addItem(it){
  if(!it) return;
  const previousSlots = WalletEconomy.slotsUsed();
  if(it.id && !STACKABLE_ITEM_IDS[it.id]){
    const idx = S.inv.findIndex(x => x && x.id === it.id);
    if(idx >= 0){
      S.inv[idx] = Object.assign({}, S.inv[idx], it);
      if(typeof RelicsAndEvents!=='undefined'&&RelicsAndEvents.onItemAdded) RelicsAndEvents.onItemAdded(it, S);
      notifyWalletSlotsChanged(previousSlots);
      toast(`物品更新：${it.name}`); sfx('ok');
      return;
    }
  }
  S.inv.push(it);
  if(typeof RelicsAndEvents!=='undefined'&&RelicsAndEvents.onItemAdded) RelicsAndEvents.onItemAdded(it, S);
  notifyWalletSlotsChanged(previousSlots);
  toast(`获得物品：${it.name}`); sfx('ok');
}
// 使用消耗品：热饼干恢复1点体力
function useItem(id){
  const idx = S.inv.findIndex(it=>it && it.id===id);
  if(idx<0) return;
  const it = S.inv[idx];
  if(it.id==='cookie'){
    if(S.st <= 0){ onStaminaExhausted(); return; }
    const previousSlots = WalletEconomy.slotsUsed();
    S.st = clamp(S.st + 1, 0, S.mst);
    if(Number(it.qty) > 1){
      it.qty = Number(it.qty) - 1;
    } else {
      S.inv.splice(idx,1);
    }
    notifyWalletSlotsChanged(previousSlots);
    sfx('ok');
    updateHUD();
    save();
    openPanel('inv');
    toast(`吃掉了热饼干，体力 +1（当前 ${S.st}/${S.mst}）`);
  }
}
function dateStr(){
  const s = (S.season!=null) ? S.season : seasonOf(S.month||3);
  return `${S.year}年 · ${seasonName(s)}`;
}
function dateStrLong(){
  const s = (S.season!=null) ? S.season : seasonOf(S.month||3);
  return `${S.year}年${SEASONS[s]} · ${S.month}月${S.day}日 ${TOD_ICON[S.tod]||''}${TODS[S.tod]||''}`;
}
function ageStr(){
  if(S.ageY<=0) return `${S.ageD}天`;
  return `${S.ageY}岁`;
}
function tierName(){ return TIERS[S.tier]||'无'; }
// 阶段显示名（内部变量保持英文，仅显示用中文）
const PHASE_NAMES = { prologue:'序章', childhood:'童年', youth:'少女期', academy:'学院篇', journey:'旅途篇', finale:'终章' };
function phaseName(){ return PHASE_NAMES[S.phase] || S.phase || ''; }
function calendarDay(year, month, day){
  return year * 365 + MONTH_DAYS.slice(1, month).reduce((sum, days) => sum + days, 0) + day - 1;
}

function setCalendarDate(st, year, month, day){
  const date = calendarDay(year, month, day);
  const thisBirthday = calendarDay(year, SYLVIA_BIRTH_MONTH, SYLVIA_BIRTH_DAY);
  const ageY = Math.max(0, year - (date < thisBirthday ? 1 : 0));
  const lastBirthday = calendarDay(ageY, SYLVIA_BIRTH_MONTH, SYLVIA_BIRTH_DAY);
  Object.assign(st, {year, month, day, season:seasonOf(month), ageY, ageD:Math.max(0, date - lastBirthday)});
  return date;
}

function setStoryCalendar(st, year, month, day=1){
  st.dayCount = Math.max(0, setCalendarDate(st, year, month, day) - calendarDay(0, SYLVIA_BIRTH_MONTH, SYLVIA_BIRTH_DAY));
}

function advanceCalendarTo(year, month, day){
  const previousYear = S.year;
  const previousAge = S.ageY;
  const previous = calendarDay(S.year, S.month, S.day);
  const current = setCalendarDate(S, year, month, day);
  S.dayCount = (S.dayCount || 0) + current - previous;
  if(current > previous) grantQuarterlyAllowance(previousYear, previousAge, previous, current);
}

function grantQuarterlyAllowance(previousYear, previousAge, previous, current){
  if(!WalletEconomy.beforeTurnpoint()) return;
  const cutoff = calendarDay(...STORY_START_DATES.s_turnpoint);
  const paid = S.economy.allowancePaid;
  let amount = 0;
  function credit(year, quarter, age){
    const key = `Y${year}-Q${quarter}`;
    if(paid[key]) return;
    paid[key] = true;
    amount += age <= 7 ? 1500 : age <= 11 ? 2000 : 3000;
  }
  for(let year = Math.max(4, previousYear); year <= Math.min(S.year, 14); year++){
    for(let quarter = 1; quarter <= 4; quarter++){
      // 季首均在二月生日之后，季首的年龄等于该日历年。
      const first = calendarDay(year, SEASON_MONTH[quarter - 1], 1);
      if(first > previous && first <= current && first < cutoff) credit(year, quarter, year);
    }
  }
  if(previousAge < 4 && S.ageY === 4){
    // 一、二月仍属于上一个日历年的冬季。
    credit(S.year - (S.month < 3 ? 1 : 0), S.season + 1, 4);
  }
  if(amount){
    WalletEconomy.earn(amount, 'quarterly_allowance');
    toast(`收到公爵府零花钱 ${WalletEconomy.format(amount)}`);
  }
}

// 日历比较：剧情可在到期时播放，也可补播此前未完成的章节。
function dateAtLeast(y, m){ return S.year > y || (S.year === y && S.month >= m); }
const STORY_START_DATES = {
  s_start:[0, SYLVIA_BIRTH_MONTH, SYLVIA_BIRTH_DAY],
  s_first_word:[0,7,1],
  s_alice_born:[2,6,1],
  s_child_days:[3,9,1],
  s_age4:[4,3,1],
  s_yaoshen:[4,12,1],
  s_sisters_grow:[5,6,1],
  s_reno_arrive:[6,3,1],
  s_alice_affinity:[7,3,1],
  s_beatrice_day:[7,12,1],
  s_micro:[8,6,1],
  s_interlude_white_night:[8,9,1],
  s_alice_wind_teach:[9,3,1],
  s_beatrice_leaves:[10,3,1],
  s_academy_start:[12,3,1],
  s_opening_ceremony:[12,3,1],
  s_noelle_meet:[12,3,1],
  s_aino_meet:[12,3,1],
  s_charlotte_meet:[12,3,1],
  s_helena:[12,9,1],
  s_aino_sparring:[12,12,1],
  s_ajun:[12,12,1],
  s_seven_mountains:[12,12,1],
  s_beach:[13,7,1],
  s_ice_melt_1:[13,9,1],
  s_ice_melt_2:[14,3,1],
  s_tree:[14,9,1],
  s_star_festival:[14,9,1],
  s_turnpoint:[14,12,1],
  s_black_name:[14,12,1],
  s_jikan_arrive:[14,12,1],
  s_north_forest:[15,3,21],
  s_glow_sheep:[15,3,21],
  s_distant_wind_1:[15,4,1],
  s_distant_wind_2:[15,4,26],
  s_words_to_wind:[15,4,1],
  s_eye_of_storm:[15,9,1],
  s_leaky_cup:[15,9,1],
  s_hearth_and_snow:[15,12,1],
  s_unseal_winter:[15,12,1],
};

function storyDateReached(sceneId, st=S){
  const date = STORY_START_DATES[sceneId];
  return !!date && calendarDay(st.year, st.month, st.day) >= calendarDay(...date);
}

// ========== TIME & STAMINA ==========
function advanceTod(n=1){
  for(let i=0;i<n;i++){
    S.tod++;
    if(S.tod>=5){ S.tod=0; advanceDay(1); }
  }
  // 不被动回复体力（体力只能通过休息/换日恢复）
  updateHUD(); save();
}
function advanceDay(n=1){
  const previousAge = S.ageY;
  for(let i=0;i<n;i++){
    const endOfMonth = S.day >= MONTH_DAYS[S.month];
    const endOfYear = endOfMonth && S.month === 12;
    advanceCalendarTo(S.year + (endOfYear ? 1 : 0), endOfYear ? 1 : S.month + (endOfMonth ? 1 : 0), endOfMonth ? 1 : S.day + 1);
    flag('talked_today', {});
    checkAgeEvents();
  }
  if(S.ageY !== previousAge) syncStatsToAge();
  // 不回复体力（体力只在休息和换季时回复）
  S.hp = clamp(S.hp+Math.floor(S.mhp*0.3),0,S.mhp);
  S.mp = clamp(S.mp+Math.floor(S.mmp*0.3),0,S.mmp);
}

function nextSeasonDate(){
  const nextSeason = (seasonOf(S.month) + 1) % 4;
  const year = S.year + (S.month === 12 ? 1 : 0);
  const month = SEASON_MONTH[nextSeason];
  const beforeNextSeason = sceneId => calendarDay(...STORY_START_DATES[sceneId]) < calendarDay(year, month, 1);
  const leadsToScene = sceneId => {
    const [sceneYear, sceneMonth] = STORY_START_DATES[sceneId];
    return !storyDateReached(sceneId) && (beforeNextSeason(sceneId) || (year === sceneYear && nextSeason === seasonOf(sceneMonth)));
  };
  if(S.phase === 'academy' && !flag('ch_beach') && leadsToScene('s_beach')) return STORY_START_DATES.s_beach;
  if(S.phase === 'journey' || S.phase === 'finale'){
    if(!flag('ch_north_forest') && leadsToScene('s_north_forest')) return STORY_START_DATES.s_north_forest;
    if(flag('ch_north_forest') && !flag('ch_distant_wind_1') && !storyDateReached('s_distant_wind_1') &&
       beforeNextSeason('s_distant_wind_1')) return STORY_START_DATES.s_distant_wind_1;
  }
  return [year, month, 1];
}

function advanceSeason(n=1, growth){
  const showGrowthHere = !growth;
  growth ||= { growthFeedback: [] };
  let changedSeason = false;
  for(let i=0;i<n;i++){
    const previousSeason = seasonOf(S.month);
    advanceCalendarTo(...nextSeasonDate());
    S.tod = 1;
    flag('talked_today', {});
    if(S.season === previousSeason) continue;
    changedSeason = true;
    S.restThisSeason = 0;
    growthSeasonTick(growth);
    // restore
    S.st = S.mst; // 换季体力回满
    S.hp = clamp(S.hp + Math.floor(S.mhp*0.5), 0, S.mhp);
    S.mp = clamp(S.mp + Math.floor(S.mmp*0.5), 0, S.mmp);
    // unlocks by age
    if(S.ageY>=1){ LOCS.study.unlock=true; LOCS.training.unlock=true; }
    if(S.ageY>=2){ LOCS.kitchen.unlock=true; LOCS.balcony.unlock=true; }
    if(S.ageY>=4){ LOCS.chapel.unlock=true; LOCS.town.unlock=true; }
    if(S.ageY>=6){ LOCS.cellar.unlock=true; }
    if(S.ageY>=8){ LOCS.beach.unlock=true; LOCS.ownroom.unlock=true; }
    if(S.ageY>=8 && S.loc==='nursery'){ S.loc='ownroom'; }
  }
  // 暑假结束后，从海滨活动场景返回学院。
  if(S.phase==='academy' && dateAtLeast(13,9) && !phaseAreaAllowed(LOCS[S.loc]?.area)){
    S.loc='dorm'; updateLocBar(); setBG('bg-img-dorm bg-room'); renderHotspots();
  }
  if(S.sickUntil && S.dayCount >= S.sickUntil){
    S.sickUntil = 0;
  }
  syncStatsToAge(growth);
  if(changedSeason){
    S.giftedSeason = {};
    if(S.seasonCharsMeta) S.seasonChars = {};
  }
  if(changedSeason && typeof RelicsAndEvents!=='undefined'&&RelicsAndEvents.onSeasonAdvanced) RelicsAndEvents.onSeasonAdvanced(S);
  if(changedSeason && typeof window!=='undefined'&&window.RaisingHub){
    const onAdv = window.RaisingHub.onSeasonAdvance || window.RaisingHub.onSeasonAdvanced;
    if(typeof onAdv==='function'){
      try { onAdv(S); } catch(e){ console.error('RaisingHub.onSeasonAdvanced', e); }
    }
  }
  updateHUD();
  save();
  renderHotspots();
  if(showGrowthHere) showSeasonGrowth(growth);
}

function showSeasonGrowth({growthFeedback}){
  growthFeedback.forEach(show=>show());
}

function spendST(n, opts){
  if(S.st < n){
    if(S.st <= 0) onStaminaExhausted();
    else toast('体力不足，请休息或推进下个季度');
    sfx('bad');
    return false;
  }
  S.st -= n; updateHUD();
  if(S.st<=0 && !opts?.deferExhaustion) onStaminaExhausted();
  return true;
}
function onStaminaExhausted(){
  toast('本季体力已耗尽，请点击「下个季度」推进时间');
}
function playStaminaActionLines(lines){
  playLines(lines, ()=>{
    enterFreeRoam({ deferGreeting: true });
    if(S.st <= 0) onStaminaExhausted();
  });
}
function checkAgeEvents(){
  // handled by phase scenes mostly
}
const AGE_FLOOR_V3 = {
  7:  { mhp: 145, mmp: 225, atk: 11, mag: 50,  pdef: 8,  mdef: 11 },
  8:  { mhp: 150, mmp: 235, atk: 12, mag: 52,  pdef: 8,  mdef: 11 },
  9:  { mhp: 162, mmp: 230, atk: 14, mag: 58,  pdef: 9,  mdef: 12 },
  11: { mhp: 170, mmp: 275, atk: 15, mag: 68,  pdef: 10, mdef: 14 },
  12: { mhp: 185, mmp: 285, atk: 18, mag: 82,  pdef: 12, mdef: 16 },
  14: { mhp: 218, mmp: 300, atk: 24, mag: 105, pdef: 15, mdef: 21 },
  15: { mhp: 235, mmp: 315, atk: 42, mag: 118, pdef: 17, mdef: 23 },
  16: { mhp: 255, mmp: 330, atk: 46, mag: 130, pdef: 19, mdef: 26 },
};
const AGE_FLOOR_V3_KEYS = [7, 8, 9, 11, 12, 14, 15, 16];

function syncStatsToAge(opts){
  // 体力上限：初始5，每2岁+1，最多额外+10（20岁时封顶15）
  S.mst = Math.max(S.mst, 5 + Math.min(10, Math.floor(S.ageY / 2)));
  S.st = Math.min(S.st, S.mst);
  // 战斗属性一律由成长系统推导（年龄 + 等级 + 四维 + 奇遇加成），面板显示值 = 实战值；不再有年龄保底表
  if(typeof Growth !== 'undefined'){ checkTierUp(opts); Growth.recompute(S); }
  if(S.ageY>=8){ if(S.phase==='prologue'||S.phase==='childhood') S.phase='youth'; }
  // 长大（年龄增长）时回满生命 / 魔力 / 体力；同一岁内反复同步只做上限夹取
  if(S._barsRefillAge == null || S.ageY > S._barsRefillAge){
    S.hp=Math.floor(S.mhp); S.mp=Math.floor(S.mmp); S.st=S.mst; S._barsRefillAge=S.ageY;
  }
  S.hp=Math.min(S.hp, Math.floor(S.mhp)); S.mp=Math.min(S.mp, Math.floor(S.mmp)); S.st=Math.min(S.st, S.mst);
  if(S.ageY>=1){ LOCS.study.unlock=true; LOCS.training.unlock=true; }
  if(S.ageY>=2){ LOCS.kitchen.unlock=true; LOCS.balcony.unlock=true; }
  if(S.ageY>=4){ LOCS.chapel.unlock=true; LOCS.town.unlock=true; }
  if(S.ageY>=6){ LOCS.cellar.unlock=true; }
  if(S.ageY>=8){ LOCS.beach.unlock=true; LOCS.ownroom.unlock=true; }
  if(S.ageY>=8 && S.loc==='nursery'){ S.loc='ownroom'; }
  updateHUD();
}
function skipDays(n){ toast("已关闭快进"); return; }
function skipToAge(y){ toast("已关闭快进，请按季度推进"); return; }

// ========== SAVE ==========
const STORY_GATE_VERSION = 3;
const STORY_GATE_FLAGS = [
  'ch_first_word','ch_alice_born','ch_child_days','ch_age4','ch_yaoshen','ch_sisters_grow',
  'ch_reno_arrive','ch_alice_affinity','ch_beatrice_day','ch_micro','ch_interlude_white_night','ch_alice_wind','ch_beatrice_leaves',
  'ch_academy','ch_opening_ceremony','met_noelle','met_aino','met_charlotte',
  'ch_helena','ch_aino_sparring','met_ajun','ch_ice_melt_1','ch_seven_mountains',
  'ch_ice_melt_2','ch_beach','ch_tree','ch_star','did_turnpoint','arrived_jikan','ch_black_name',
  'ch_north_forest','ch_glow_sheep','ch_distant_wind_1','ch_words_to_wind','ch_eye_of_storm','ch_leaky_cup'
];
const STORY_GATE_ACADEMY_FLAGS = [
  'ch_helena','ch_aino_sparring','met_ajun','ch_ice_melt_1','ch_seven_mountains',
  'ch_ice_melt_2','ch_beach','ch_tree','ch_star','did_turnpoint','arrived_jikan','ch_black_name',
  'ch_north_forest','ch_glow_sheep','ch_distant_wind_1','ch_words_to_wind','ch_eye_of_storm','ch_leaky_cup'
];
const STORY_GATE_JOURNEY_FLAGS = [
  'arrived_jikan','ch_black_name','ch_north_forest','ch_glow_sheep',
  'ch_distant_wind_1','ch_words_to_wind','ch_eye_of_storm','ch_leaky_cup'
];
const STORY_GATE_BY_SCENE = {
  s_first_word:['ch_first_word'],
  s_alice_born:['ch_alice_born'],
  s_child_days:['ch_child_days'],
  s_age4:['ch_age4'],
  s_yaoshen:['ch_yaoshen'],
  s_sisters_grow:['ch_sisters_grow'],
  s_reno_arrive:['ch_reno_arrive'],
  s_alice_affinity:['ch_alice_affinity'],
  s_beatrice_day:['ch_beatrice_day'],
  s_micro:['ch_micro'],
  s_interlude_white_night:['ch_interlude_white_night'],
  s_alice_wind_teach:['ch_alice_wind'],
  s_beatrice_leaves:['ch_beatrice_leaves'],
  s_academy_start:['ch_academy'],
  s_opening_ceremony:['ch_opening_ceremony'],
  s_noelle_meet:['met_noelle'],
  s_aino_meet:['met_aino'],
  s_charlotte_meet:['met_charlotte'],
  s_helena:['ch_helena'],
  s_aino_sparring:['ch_aino_sparring'],
  s_ajun:['met_ajun'],
  s_ice_melt_1:['ch_ice_melt_1'],
  s_seven_mountains:['ch_seven_mountains'],
  s_ice_melt_2:['ch_ice_melt_2'],
  s_beach:['ch_beach'],
  s_tree:['ch_tree'],
  s_star_festival:['ch_star'],
  s_turnpoint:['did_turnpoint'],
  s_jikan_arrive:['arrived_jikan'],
  s_black_name:['ch_black_name'],
  s_north_forest:['ch_north_forest'],
  s_glow_sheep:['ch_glow_sheep'],
  s_distant_wind_1:['ch_distant_wind_1'],
  s_distant_wind_2:['ch_distant_wind_2'],
  s_words_to_wind:['ch_words_to_wind'],
  s_eye_of_storm:['ch_eye_of_storm'],
  s_leaky_cup:['ch_leaky_cup'],
  s_hearth_and_snow:['ch_hearth_and_snow'],
  s_unseal_winter:['ch_unseal_winter']
};

function markStoryGateCompleted(sceneId){
  const keys=STORY_GATE_BY_SCENE[sceneId]||[];
  let changed=false;
  keys.forEach(k=>{
    if(!flag(k)){ flag(k,1); changed=true; }
  });
  if(changed) save();
  return changed;
}

function migrateStorySave(raw){
  if(!raw || typeof raw!=='object') raw={};
  WalletEconomy.migrateState(raw);
  raw.flags=Object.assign({},raw.flags||{});
  // 清理旧存档中的穆萨关系与当季赠礼记录。
  delete raw.know?.musa;
  delete raw.love?.musa;
  for(const gifts of Object.values(raw.giftedSeason || {})) delete gifts?.musa;
  for(const schedule of Object.values(raw.seasonChars || {})) delete schedule?.musa;
  if((raw.storyGateVersion||0) < STORY_GATE_VERSION){
    const ph=raw.phase||'prologue';
    const repairKeys=(ph==='journey'||ph==='finale')
      ? STORY_GATE_JOURNEY_FLAGS
      : ph==='academy'
        ? STORY_GATE_ACADEMY_FLAGS
        : STORY_GATE_FLAGS;
    repairKeys.forEach(k=>{ delete raw.flags[k]; });
    raw.storyPending=[];
    raw.storyGateVersion=STORY_GATE_VERSION;
    raw.flags.story_gate_repaired_v3=1;
  }
  if(!Array.isArray(raw.storyPending)) raw.storyPending=[];
  if(Number.isInteger(raw.month) && raw.month >= 1 && raw.month <= 12) raw.season = seasonOf(raw.month);
  if(raw.equippedStaff !== 'eclipse_wand' && raw.equippedStaff !== 'north_saint_staff') raw.equippedStaff = 'none';
  // 成长系统 v1 迁移：四维一位小数、上限 999、经验 Lv×100、等阶补齐、战斗属性改为推导值
  if(typeof Growth !== 'undefined'){ try { Growth.migrate(raw); } catch(e){ console.error('Growth.migrate', e); } }
  raw.mst = Math.max(Number(raw.mst) || 5, 5 + Math.min(10, Math.floor((Number(raw.ageY) || 0) / 2)));
  return raw;
}

function save(){
  try{
    const sa = getStorageAdapter();
    if(sa && typeof sa.writeVersioned === 'function'){
      sa.writeVersioned(SAVE_KEY, S, 2);
    } else {
      localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    }
  }catch(e){}
  if(typeof VNUx!=='undefined'&&VNUx.onAutoSave) VNUx.onAutoSave(S);
}
function load(){
  try{
    const sa = getStorageAdapter();
    let parsed = null;
    if(sa && typeof sa.readVersioned === 'function'){
      const res = sa.readVersioned(SAVE_KEY);
      if(res && res.ok && res.data && typeof res.data === 'object'){
        parsed = res.data;
        if(res.recoveredFromBackup){
          console.warn('[save] 主存档校验异常，已从备份自动恢复');
        }
      }
    } else {
      const r=localStorage.getItem(SAVE_KEY);
      if(r) parsed = JSON.parse(r);
    }
    if(parsed){
      const raw=migrateStorySave(parsed);
      S=Object.assign(baseState(), raw);
      stageLoadPending = true;
      if(S.equippedStaff !== 'eclipse_wand' && S.equippedStaff !== 'north_saint_staff') S.equippedStaff = 'none';
      if(typeof window !== 'undefined') window.S = S;
      if(typeof BranchingDirector !== 'undefined' && BranchingDirector.ensureCausalState) BranchingDirector.ensureCausalState(S);
      if(typeof RelicsAndEvents !== 'undefined' && RelicsAndEvents.ensureRelicsState) RelicsAndEvents.ensureRelicsState(S);
      if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.onStateLoaded === 'function'){
        try { window.RaisingHub.onStateLoaded(S); } catch(e){}
      }
      save();
      return true;
    }
  }catch(e){ console.error('load save',e); }
  return false;
}
function saveCodex(){
  try {
    const sa = getStorageAdapter();
    if(sa && typeof sa.setJSON === 'function') sa.setJSON(CODEX_KEY, codex);
    else localStorage.setItem(CODEX_KEY, JSON.stringify(codex));
  } catch(e){}
}
function reloadCodexFromStorage(){
  const fresh = readCodexRawFromStorage();
  if(codex && typeof codex === 'object'){
    Object.keys(codex).forEach(k => {
      if(!Object.prototype.hasOwnProperty.call(fresh, k)) delete codex[k];
    });
    Object.assign(codex, fresh);
  } else {
    codex = fresh;
  }
  if(typeof window !== 'undefined') window.codex = codex;
  try {
    const codexNum = Object.keys((S && S.ach) || {}).length || codex.eggs || 0;
    const ccEl = $('codex-count');
    if(ccEl){
      ccEl.textContent = `${codexNum}`;
      ccEl.classList.toggle('is-zero', codexNum <= 0);
    }
  } catch(e){}
  return codex;
}
function hasSave(){
  const sa = getStorageAdapter();
  if(sa && typeof sa.readVersioned === 'function'){
    try {
      const res = sa.readVersioned(SAVE_KEY);
      return !!(res && res.ok && res.data);
    } catch(e){}
  }
  try { return !!localStorage.getItem(SAVE_KEY); } catch(e){ return false; }
}
function updateContinueBtn(){
  const saved = hasSave();
  show('btn-continue', saved);
  show('v3-prism-start', !saved);
  if(typeof window !== 'undefined' && window.TitleDirector && typeof window.TitleDirector.syncArchiveMeta === 'function'){
    try { window.TitleDirector.syncArchiveMeta(); } catch(e){}
  }
}

// ========== HUD / UI ==========
function isSystemAwakened(){
  return !!(flag('system_awakened') || S.phase !== 'prologue' || flag('named') || (S.ageY || 0) > 0 || S.freeRoam || roamDialogActive);
}
function syncStageChromeMode(){
  if(typeof document === 'undefined' || !document.body) return;
  const cl = document.body.classList;
  const age = Number(S.ageY) || 0;
  const awakened = isSystemAwakened();
  const inMainStory = !S.freeRoam && !roamDialogActive && (
    !!currentScene ||
    !!storyChain ||
    S.phase === 'prologue' ||
    (Array.isArray(S.storyPending) && S.storyPending.length > 0)
  );
  cl.toggle('stage-pre-system', !awakened);
  cl.toggle('stage-story', inMainStory);
  cl.toggle('stage-infant', age < 1);
  cl.toggle('stage-early-child', age >= 1 && age < 4);
  cl.toggle('stage-no-arena', !hasSkill('virtual_duel') && S.phase !== 'academy' && S.phase !== 'journey' && S.phase !== 'finale');
  cl.toggle('stage-no-causal', age < 4);
}
function syncRaisingHubSafe(){
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.syncSylviaHub === 'function'){
    try { window.RaisingHub.syncSylviaHub(); } catch(e){}
  }
}
function setDialogHidden(hidden){
  const on = !!hidden;
  const tb = $('text-box');
  if(tb) tb.classList.toggle('dialog-hidden', on);
  if(typeof document !== 'undefined' && document.body){
    document.body.classList.toggle('dialog-hidden', on);
  }
}
function shouldPreHideDialogOnRoamLoad(curSc, curChain){
  if(!S || !S.freeRoam) return false;
  if(curSc && SCENES[curSc]) return false;
  if(curChain && Array.isArray(curChain.queue) && curChain.idx < curChain.queue.length) return false;
  if(Array.isArray(S.storyPending) && S.storyPending.some(id => SCENES[id])) return false;
  if(typeof checkStoryGates === 'function' && checkStoryGates({ peek: true })) return false;
  if(S.seasonFlavorPending) return false;
  return true;
}
function setAwaitingChoiceUI(on){
  const tb = $('text-box');
  if(tb) tb.classList.toggle('awaiting-choice', !!on);
}
const WALLET_COIN_NAMES = { gold:'金币', silver:'银币', copper:'铜币' };

function updateWalletHUD(){
  const value = $('hud-gold-val');
  if(!value) return;
  const wallet = WalletEconomy;
  const total = wallet.total();
  const formatted = wallet.format(total);
  value.textContent = formatted;
  $('hud-gold').setAttribute('aria-label', `钱包，持有 ${formatted}`);
  const denom = Object.keys(wallet.DENOMINATIONS).find(key=>total >= wallet.DENOMINATIONS[key]) || 'copper';
  const icon = $('hud-wallet-coin');
  const iconSrc = `assets/items/coin_${denom}.webp`;
  if(icon.getAttribute('src') !== iconSrc) icon.setAttribute('src', iconSrc);
  if($('hud-wallet-panel').hidden) return;

  const balance = wallet.walletCopper();
  $('hud-wallet-balance').textContent = wallet.format(balance);
  const unlocked = wallet.isBackpackUnlocked();
  $('hud-wallet-backpack').hidden = !unlocked;
  if(!unlocked) return;

  const bag = wallet.bagCoins();
  for(const key of Object.keys(bag)) $('hud-wallet-bag-' + key).textContent = bag[key];
  $('hud-wallet-bag-value').textContent = wallet.format(total - balance);
  $('hud-wallet-slots').textContent = `${wallet.slotsUsed()}/${wallet.SLOT_CAP} 格`;

  const selected = $('hud-wallet-denom').value;
  const count = $('hud-wallet-count').valueAsNumber;
  const valid = Number.isInteger(count) && count > 0 && count <= wallet.SLOT_CAP;
  const cost = wallet.DENOMINATIONS[selected] * count;
  const label = valid ? ` · ${wallet.format(cost)}` : '';
  const toBag = $('hud-wallet-to-bag');
  const toWallet = $('hud-wallet-to-wallet');
  toBag.textContent = '装入背包' + label;
  toWallet.textContent = '放回钱包' + label;
  toBag.disabled = !valid || balance < cost || !wallet.hasRoom(count);
  toWallet.disabled = !valid || bag[selected] < count;
}

function setWalletPanelOpen(open){
  const panel = $('hud-wallet-panel');
  if(!panel || panel.hidden === !open) return false;
  panel.hidden = !open;
  $('hud-gold').setAttribute('aria-expanded', String(open));
  if(open) updateWalletHUD();
  return true;
}

if($('hud-wallet-panel')){
  $('hud-gold').addEventListener('click', ()=>setWalletPanelOpen($('hud-wallet-panel').hidden));
  $('hud-wallet-denom').addEventListener('change', updateWalletHUD);
  $('hud-wallet-count').addEventListener('input', updateWalletHUD);
  for(const [id, move] of [['hud-wallet-to-bag', WalletEconomy.moveToBag], ['hud-wallet-to-wallet', WalletEconomy.moveToWallet]]){
    $(id).addEventListener('click', ()=>{
      if(move($('hud-wallet-denom').value, $('hud-wallet-count').valueAsNumber)) save();
    });
  }
  document.addEventListener('pointerdown', event=>{
    if(!event.target.closest?.('#hud-gold, #hud-wallet-panel')) setWalletPanelOpen(false);
  });
  document.addEventListener('wallet:change', ()=>{
    updateWalletHUD();
    const body = $('panel-body');
    if(isOverlayVisible('panel') && body?.querySelector('.inv-gb-shell')){
      renderGraphicalInventoryPanel(body);
    }
  });
}

function updateHUD(){
  syncHudChipLabels();
  syncStageChromeMode();
  const named = flag('named');
  const showHudFace = !!(named || (S.ageY || 0) >= 1 || S.alias);
  $('hud-name').textContent = !named ? (S.alias || '？？？') : (S.alias || '希尔维亚');
  $('hud-age').textContent = ageStr();
  $('hud-tier').textContent = tierName();
  updateWalletHUD();
  $('hud-date').textContent = dateStr();
  $('hud-tod').textContent = phaseName();
  const hpP=S.mhp?S.hp/S.mhp*100:0, mpP=S.mmp?S.mp/S.mmp*100:0, stP=S.mst?S.st/S.mst*100:0;
  $('hud-hp').style.width=hpP+'%'; $('hud-hp-num').textContent=`${S.hp}/${S.mhp}`;
  $('hud-mp').style.width=mpP+'%'; $('hud-mp-num').textContent=`${S.mp}/${S.mmp}`;
  $('hud-st').style.width=stP+'%'; $('hud-st-num').textContent=`${S.st}/${S.mst}`;
  const face = $('hud-face-img');
  const crest = $('hud-crest');
  if(!showHudFace){
    if(crest) crest.classList.remove('hidden');
    if(face){
      face.onerror = null;
      face.style.opacity = '0';
      face.style.filter = 'none';
      face.src = TRANSPARENT_IMG_SRC;
      face.alt = '';
    }
  } else {
    if(crest) crest.classList.add('hidden');
    if(face){
      face.style.opacity = '1';
      face.style.filter = 'none';
      const src = resolvePortrait('sylvia', 'normal') || resolvePortraitFallback('sylvia', 'normal');
      if(src){
        face.onerror = ()=>{
          FAILED_PORTRAIT_URLS.add(src);
          const fb = resolvePortraitFallback('sylvia', 'normal');
          if(fb && fb !== src){ face.onerror = null; face.src = fb; }
          else { face.onerror = null; face.src = TRANSPARENT_IMG_SRC; face.style.opacity = '0'; if(crest) crest.classList.remove('hidden'); }
        };
        face.src = src;
        face.alt = S.alias || '希尔维亚';
      }
    }
  }
  updateContinueBtn();
  const codexNum = Object.keys(S.ach||{}).length || codex.eggs || 0;
  const ccEl = $('codex-count');
  if(ccEl){
    ccEl.textContent = `${codexNum}`;
    ccEl.classList.toggle('is-zero', codexNum <= 0);
  }
  if(typeof syncActionBarAvailability === 'function') syncActionBarAvailability();
}

let outgoingBackground = null;
function setBG(cls, options={}){
  const bg=$('bg');
  if(!bg) return;
  const newCls = (cls||'bg-title').trim();
  if(!options.stageApplied && !S.freeRoam && stageSurface === 'vn' &&
      !['bg-pick','bg-battle','bg-duel','bg-title'].includes(newCls) && stageState.bgKey !== newCls){
    commitStage(reduceStage(stageState, { bgKey:newCls }));
  }
  const current = bg.dataset.cls;
  const instant = options.instant || stageInstant() || !!stagePause;
  if(current === newCls && !instant) return;
  const inTransition = !!outgoingBackground;
  outgoingBackground?.remove();
  outgoingBackground = null;
  if(current === newCls) return;
  if(current && !instant && !inTransition){
    const css = getComputedStyle(bg);
    const outgoing = document.createElement('div');
    outgoing.setAttribute('aria-hidden', 'true');
    Object.assign(outgoing.style, {
      position:'fixed', inset:'0', zIndex:css.zIndex, pointerEvents:'none',
      backgroundImage:css.backgroundImage, backgroundColor:css.backgroundColor,
      backgroundPosition:css.backgroundPosition, backgroundSize:css.backgroundSize,
      backgroundRepeat:css.backgroundRepeat, filter:css.filter
    });
    bg.after(outgoing);
    outgoingBackground = outgoing;
    outgoing.animate([{ opacity:1 }, { opacity:0 }], { duration:220, easing:'ease-out' }).onfinish = ()=>{
      outgoing.remove();
      if(outgoingBackground === outgoing) outgoingBackground = null;
    };
  }
  if(!['bg-pick','bg-battle','bg-duel','bg-title'].includes(newCls)) S.bg = newCls;
  bg.dataset.cls = newCls;
  bg.className = newCls;
  bg.style.opacity = '1';
}

// ========== STAGE STATE ==========
const STAGE_SEATS = ['left', 'center', 'right', 'fourth'];
const STAGE_ANCHORS = [[], [50], [30, 70], [26, 50, 74], [17, 39, 61, 83]];
const STAGE_MODES = new Set(['ensemble', 'subjective', 'solo', 'empty', 'cg']);
const STAGE_LOOKS = new Set(['auto', 'original', 'disguise']);
const STAGE_CAMERAS = new Set(['full', 'bust', 'closeup']);
const STAGE_FULL_CAMERA = Object.freeze({ mode:'full', target:null });
const STAGE_POV = { s_beatrice_answer: 'beatrice' };

// Scene-specific cues from the original text. Match exact text prefixes, never infer departures from prose.
const LEGACY_STAGE_CUES = {
  s_beatrice_leaves: [['马车走远了。门口变得安静。', { exit: ['beatrice', 'sophia', 'claude'] }]],
  s_beatrice_day: [
    ['她收回手，转身走了，背影深藏功与名。', { exit: ['sylvia'] }],
    ['晚上。我躺在床上，把这一天像放电影一样过了一遍。', { cut: true, mode: 'empty', bg: 'bg-img-ownroom bg-night' }],
  ],
  s_noelle_meet: [['她停下脚步，回过头，表情有些意外。然后她转身离开了。', { exit: ['noelle'] }]],
  s_helena: [['她上了马车，从窗户探出头挥手：', { exit: ['helena'] }]],
  s_ice_melt_1: [['她走了。步伐和来的时候一样，没有回头。', { exit: ['aino'] }]],
  v_charlotte_memorial_r2: [
    ['金发少女恢复了平日昂首挺胸的气派，踩着积水干脆利落地走远了。', { exit: ['charlotte'] }],
    ['夏洛特拎起小铁铲转身离开，走过拐角前脚步比平时慢了半拍。', { exit: ['charlotte'] }],
  ],
};
function legacyStageCue(sceneId, line){
  if(typeof line.text !== 'string') return {};
  // The projection is an explicit sequence of new compositions with the same lecturer.
  if(sceneId === 's_seven_mountains' && line.portraits?.some(p=>p?.id === 'teacher_middle' && p.slot === 'right')){
    return { cut: true };
  }
  return LEGACY_STAGE_CUES[sceneId]?.find(([prefix])=>line.text.startsWith(prefix))?.[1] || {};
}
function createStageState(context={}){
  return {
    sceneInstance: context.sceneInstance || 'vn', shotId: 0, beat: 0,
    surface: 'vn', mode: context.mode || 'ensemble', povId: context.povId === undefined ? 'sylvia' : context.povId,
    bgKey: context.bgKey || '', loc: context.loc || null, cgKey: null,
    look: context.look || 'auto', actors: {}, seatsByActor: {}, departed: {},
    speakerId: null, thinkerId: null, focusId: null, camera:STAGE_FULL_CAMERA
  };
}
function SCENE_CUT(options={}){ return { kind:'cut', stage:{ ...options, cut:true } }; }
function ENTER(id, options={}){ return { stage:{ enter:[{ ...options, id }] } }; }
function EXIT(...ids){ return { stage:{ exit:ids.flat() } }; }
function TALK(speakerId, emo, text, options={}){ return { ...options, kind:'talk', speakerId, emo, text }; }
function THINK(thinkerId, text, stage){ return { kind:'think', thinkerId, text, stage }; }
function NARR(text, stage){ return { kind:'narr', text, stage }; }

function stageEntry(entry){
  if(typeof entry === 'string') return { id:entry };
  if(Array.isArray(entry)){
    const [id, slot, emo, active] = entry;
    return { id, slot, emo, active };
  }
  return entry;
}
function normalizeStageLine(raw, state, sceneId, keepCg=false){
  const line = typeof raw === 'string' ? { text:raw } : raw;
  const cue = legacyStageCue(sceneId, line);
  const explicit = line.stage && typeof line.stage === 'object';
  const action = explicit ? line.stage : cue;
  const legacy = !explicit && !line.kind;
  const list = legacy && Array.isArray(line.portraits) ? line.portraits.filter(Boolean).map(stageEntry) : null;
  const active = list?.find(p=>p.active !== false)?.id;
  const mono = !line.ch && !line.speaker && list?.length === 1 && list[0].active === true;
  const speakerId = line.kind === 'narr' || line.kind === 'think' ? null :
    line.speakerId || line.ch || (line.speaker && (speakerIdFromName(line.speaker) || active)) || null;
  const thinkerId = line.thinkerId || (mono ? list[0].id : null);
  const displayed = typeof line.text === 'function' || !!line.text || !!line.choices || !!line.cg && line.cg !== 'end';
  const loc = action.loc || line.loc;
  const validLoc = loc && Object.hasOwn(LOCS, loc) ? loc : state.loc;
  const bgKey = (action.bg || line.bg || (loc && Object.hasOwn(LOCS, loc) && (LOCS[loc].bg || 'bg-room')) || state.bgKey).trim();
  const pov = Object.hasOwn(action, 'povId') ? action.povId : Object.hasOwn(line, 'povId') ? line.povId :
    Object.hasOwn(action, 'pov') ? action.pov : line.pov;
  const povId = typeof pov === 'string' || pov === null ? pov : pov === false ? 'sylvia' : state.povId;
  const cgName = action.cg ?? line.cg;
  let cgKey = state.cgKey;
  if(cgName !== undefined) cgKey = cgName === 'end' ? null : cgName || null;
  else if(cgKey && !keepCg && !line.choices && !line.freeRoam && !line.card && (displayed || action.cut || bgKey !== state.bgKey || validLoc !== state.loc || povId !== state.povId)) cgKey = null;
  const mode = cgKey ? 'cg' : action.mode || (state.mode === 'cg' || action.cut ? 'ensemble' : state.mode);
  const enter = list ? list.map(p=>({ ...p, replace:true,
    slot:list.length === 1 && p.slot === 'center' && !mono ? undefined : p.slot
  })) : [];
  if(legacy && !list && line.ch) enter.push({ id:line.ch, emo:line.emo || 'normal', pos:line.pos, implicit:true });
  for(const p of [line.show, line.enter, action.show, action.enter].flat().filter(Boolean)){
    enter.push({ ...stageEntry(p), implicit:false, replace:true });
  }
  return {
    bgKey, loc:validLoc, povId, cgKey, mode,
    cut:!!action.cut, hold:(action.continuity || line.continuity) === 'hold',
    clear:!!action.clear || !!list && list.length === 0,
    exit:[action.exit, action.hide, line.exit, line.hide].flat().filter(id=>typeof id === 'string'), enter,
    pose:{ ...action.pose, ...(speakerId && line.emo ? { [speakerId]:line.emo } : {}) },
    displayed, speakerId, thinkerId, kind:line.kind, focus:action.focus,
    legacy, look:action.look, camera:action.camera ?? action.cam ?? action.shotZoom ?? line.camera ?? line.cam ?? line.shotZoom
  };
}
function reduceStage(previous, command){
  const changedMode = STAGE_MODES.has(command.mode) && command.mode !== previous.mode;
  const identityCut = changedMode || command.povId !== undefined && command.povId !== previous.povId ||
    command.cgKey !== undefined && command.cgKey !== previous.cgKey;
  const moved = command.loc !== undefined && command.loc !== previous.loc;
  const changedBg = command.bgKey !== undefined && command.bgKey !== previous.bgKey;
  const cut = identityCut || moved || (!command.hold && (command.cut || changedBg));
  const next = {
    ...previous,
    shotId:previous.shotId + (cut ? 1 : 0), beat:previous.beat + (command.displayed ? 1 : 0),
    bgKey:command.bgKey ?? previous.bgKey, loc:command.loc === undefined ? previous.loc : command.loc,
    povId:command.povId === undefined ? previous.povId : command.povId,
    cgKey:command.cgKey === undefined ? previous.cgKey : command.cgKey,
    mode:changedMode ? command.mode : previous.mode,
    look:STAGE_LOOKS.has(command.look) ? command.look : previous.look,
    actors:cut || command.clear ? {} : { ...previous.actors },
    seatsByActor:cut ? {} : { ...previous.seatsByActor },
    departed:cut ? {} : { ...previous.departed },
    speakerId:command.displayed ? command.speakerId || null : cut ? null : previous.speakerId,
    thinkerId:command.displayed ? command.thinkerId || null : cut ? null : previous.thinkerId,
    focusId:cut ? null : previous.focusId,
    camera:cut || command.clear ? STAGE_FULL_CAMERA : previous.camera || STAGE_FULL_CAMERA
  };
  for(const id of command.exit || []){
    if(!Object.hasOwn(CHARS, id)) continue;
    delete next.actors[id];
    next.departed[id] = true;
  }
  if(next.cgKey || next.mode === 'empty'){
    next.actors = {};
    next.focusId = null;
    next.camera = STAGE_FULL_CAMERA;
    return next;
  }
  const lead = next.povId;
  const reserved = lead && next.mode === 'ensemble' ? 'left' : null;
  const entries = new Map();
  for(const p of command.enter || []){
    if(!p || !Object.hasOwn(CHARS, p.id)) continue;
    entries.set(p.id, { ...entries.get(p.id), ...p });
  }
  const lineup = Array.from(entries.values());
  const entryPriority = p=>reserved && p.id === lead ? 2 : Object.hasOwn(next.seatsByActor, p.id) ? 1 : 0;
  lineup.sort((a,b)=>entryPriority(b) - entryPriority(a));
  for(const p of lineup){
    const id = p.id;
    const actor = Object.hasOwn(next.actors, id) ? next.actors[id] : null;
    if(!actor && p.implicit && next.departed[id]) continue;
    if(actor){
      next.actors[id] = { ...actor, emo:p.emo || actor.emo, look:STAGE_LOOKS.has(p.look) ? p.look : actor.look, pinned:p.pinned ?? actor.pinned };
      continue;
    }
    if(next.mode === 'solo' && Object.keys(next.actors).length) continue;
    const occupied = new Map(Object.entries(next.actors).map(([key,a])=>[a.seat, key]));
    const locked = next.seatsByActor[id];
    const hint = p.seat || p.slot || p.pos;
    const desired = next.mode === 'solo' ? 'center' : reserved && id === lead ? reserved : hint;
    const order = next.mode === 'subjective' ? ['center','right','left'] : reserved ? ['right','center','left'] : ['left','right','center'];
    const seats = next.mode === 'solo' ? ['center'] : [locked, desired, ...order, 'fourth'].filter(seat=>
      STAGE_SEATS.includes(seat) && (seat !== reserved || id === lead || seat === locked));
    // Keep the POV seat available when possible, but use it if the other three are occupied.
    if(reserved && id !== lead) seats.push(reserved);
    let seat = seats.find(s=>!occupied.has(s));
    if(!seat && p.replace && occupied.size === STAGE_SEATS.length){
      const preferred = locked || (id === lead ? reserved : null);
      const victim = Object.entries(next.actors).filter(([key,a])=>
        (preferred ? a.seat === preferred : seats.includes(a.seat) && a.seat !== reserved) &&
        a.seat !== 'center' && key !== lead &&
        key !== (command.protectedSpeakerId === undefined ? next.speakerId : command.protectedSpeakerId) &&
        !a.pinned && next.beat - a.enteredBeat >= 2 && !entries.has(key)
      ).sort(([,a],[,b])=>(a.lastSpokeBeat ?? -1) - (b.lastSpokeBeat ?? -1) ||
        a.enteredBeat - b.enteredBeat || STAGE_SEATS.indexOf(a.seat) - STAGE_SEATS.indexOf(b.seat))[0];
      if(victim){
        seat = victim[1].seat;
        delete next.actors[victim[0]];
      }
    }
    if(!seat) continue;
    // Only the most recent occupant can reclaim a seat after leaving it.
    for(const [priorId, priorSeat] of Object.entries(next.seatsByActor)){
      if(priorId !== id && priorSeat === seat) delete next.seatsByActor[priorId];
    }
    next.seatsByActor[id] = seat;
    delete next.departed[id];
    next.actors[id] = {
      seat, emo:p.emo || 'normal', look:STAGE_LOOKS.has(p.look) ? p.look : 'auto',
      pinned:!!p.pinned, enteredBeat:command.entryBeat ?? next.beat, lastSpokeBeat:null
    };
  }
  for(const [id,emo] of Object.entries(command.pose || {})){
    if(Object.hasOwn(next.actors, id) && typeof emo === 'string' && emo) next.actors[id] = { ...next.actors[id], emo };
  }
  if(next.speakerId && Object.hasOwn(next.actors, next.speakerId) && command.displayed){
    const actor = next.actors[next.speakerId];
    next.actors[next.speakerId] = { ...actor, lastSpokeBeat:next.beat };
  }
  if(command.focus !== undefined || command.displayed) next.focusId = command.focus !== undefined ? command.focus : next.speakerId;
  const priorFocus = next.focusId;
  if((command.displayed && !next.speakerId) || !Object.hasOwn(next.actors, next.focusId)) next.focusId = null;
  if(command.camera !== undefined){
    const request = typeof command.camera === 'string' ? { mode:command.camera } : command.camera;
    const actors = Object.keys(next.actors);
    const target = request?.target ?? [next.speakerId, next.focusId, priorFocus, previous.focusId]
      .find(id=>Object.hasOwn(next.actors, id)) ?? (actors.length === 1 ? actors[0] : null);
    next.camera = STAGE_CAMERAS.has(request?.mode) && request.mode !== 'full' && Object.hasOwn(next.actors, target)
      ? { mode:request.mode, target } : STAGE_FULL_CAMERA;
  } else if(!Object.hasOwn(next.actors, next.camera.target)){
    next.camera = STAGE_FULL_CAMERA;
  }
  return next;
}

// ========== STAGE DOM ==========
var PORTRAIT_SLOTS = STAGE_SEATS.map(seat=>'p-' + seat);
var stage = []; // Compatibility view used by the exploration map and BranchingDirector.
var curSpeakerId = null;
let stageState = createStageState();
let stageInstance = 0;
let stageSurface = 'vn';
let stageAIContext = null;
let stageAIRequest = null;
const stageImages = new Map();
let stageCameraResizeObserver;
let stagePause = null;

// Coordinates are normalized to the source artwork, including its transparent margins.
function stagePortraitEyes(id, source){
  if(id === 'fashen') return [0.51, 0.276, 0.174];
  if(id === 'aino') return /aino_(serious|shy|smile)\./.test(source) ? [0.43, 0.34, 0.026] : [0.50, 0.175, 0.012];
  if(id === 'sylvia'){
    if(source.includes('_child_')) return [0.50, 0.255];
    if(source.includes('_disguise_')) return [0.49, 0.211];
    return [0.50, source.includes('_young_') ? 0.236 : 0.22];
  }
  if(id === 'beatrice'){
    if(source.includes('_young_')) return [0.52, 0.224];
    return [source.includes('_teenage_') ? 0.47 : 0.50, 0.25];
  }
  return [0.50, source.includes('_child_') ? 0.255 : 0.21];
}

function frameStagePortrait(el, portrait, mode){
  if(!el || !portrait || el.classList.contains('hidden') || !portrait.offsetHeight) return;
  const width = portrait.offsetWidth;
  const height = portrait.offsetHeight;
  const aspect = portrait.naturalWidth / portrait.naturalHeight || width / height;
  const paintedWidth = Math.min(width, height * aspect);
  const paintedHeight = paintedWidth / aspect;
  const [eyeX, eyeY, crown = 0.045] = portrait.tagName === 'IMG'
    ? stagePortraitEyes(el.dataset.char, portrait.getAttribute('src') || '') : [0.5, 0.37, 0.17];
  const x = (width - paintedWidth) / 2 + paintedWidth * eyeX;
  const y = height - paintedHeight + paintedHeight * eyeY;
  const box = el.getBoundingClientRect();
  const offsetX = portrait.offsetLeft + x - el.offsetWidth / 2;
  const screenY = box.top + portrait.offsetTop + y;
  const zoom = mode === 'closeup' ? 1.65 : 1.32;
  const desiredEye = innerHeight * (mode === 'closeup' ? 0.37 : 0.34);
  const headroom = innerHeight * 0.075;
  const eyeLine = Math.max(desiredEye, headroom + paintedHeight * (eyeY - crown) * zoom);
  portrait.style.setProperty('--stage-eye', x + 'px ' + y + 'px');
  portrait.style.setProperty('--stage-pan', -offsetX + 'px, ' + (eyeLine - screenY) + 'px');
}

function refreshStageCamera(){
  const camera = stageState.camera;
  if(!camera?.target) return;
  const slot = $('p-' + stageState.actors[camera.target]?.seat);
  if(slot?.dataset.char !== camera.target) return;
  const img = slot.querySelector('img');
  frameStagePortrait(slot, img.style.display === 'none' ? slot.querySelector('.stage-css-portrait') : img, camera.mode);
}

function stageInstant(){
  return !!(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || window.VNUx?.isSkipMode?.());
}
function clearPortraitLeaveTimer(el){
  if(el?._leaveTimer) clearTimeout(el._leaveTimer);
  if(el) el._leaveTimer = null;
  el?.classList.remove('ps-leave');
}
function resetStageSlot(el){
  if(!el) return;
  el._stageRequest = null;
  el._stageBinding = null;
  el._stageMotion?.cancel();
  el._stageMotion = null;
  el.querySelector('img')?.getAnimations().forEach(animation=>animation.cancel());
  clearPortraitLeaveTimer(el);
  el.classList.add('hidden');
  el.classList.remove('active','dim','ps-enter','ps-leave','stage-listener','stage-focus','stage-camera-target');
  el.style.removeProperty('--stage-anchor');
  el.style.pointerEvents = '';
  el.style.cursor = '';
  el.onclick = null;
  delete el.dataset.char;
  delete el.dataset.emo;
  el.querySelector('.stage-css-portrait')?.remove();
  el.querySelector('.stage-expression-outgoing')?.remove();
  const img = el.querySelector('img');
  img.onerror = null;
  img.style.visibility = '';
  img.style.display = '';
  img.style.removeProperty('--stage-eye');
  img.style.removeProperty('--stage-pan');
}
function clearPortraits(){
  PORTRAIT_SLOTS.forEach(id=>resetStageSlot($(id)));
  if($('css-portraits')) $('css-portraits').innerHTML = '';
  const root = $('portraits');
  if(root){
    root.dataset.camera = 'full';
    root.dataset.count = '0';
  }
  if($('bg')) $('bg').dataset.camera = 'full';
  stage = [];
  stageState = reduceStage(stageState, { cut:true });
}
function decodeStageImage(url){
  if(!url || FAILED_PORTRAIT_URLS.has(url)) return Promise.resolve(false);
  if(!stageImages.has(url)){
    const img = new Image();
    img.src = url;
    stageImages.set(url, img.decode().then(()=>true, ()=>{
      FAILED_PORTRAIT_URLS.add(url);
      return false;
    }));
  }
  return stageImages.get(url);
}
function createStageFallback(id){
  const [name, icon] = CSS_CHARS[id] || [CHARS[id]?.short || id, ''];
  const portrait = document.createElement('div');
  portrait.className = 'stage-css-portrait css-p ' + (CHARS[id]?.css || id);
  portrait.dataset.char = id;
  const face = document.createElement('div');
  face.className = 'face';
  face.textContent = icon;
  const label = document.createElement('div');
  label.className = 'cn';
  label.textContent = name;
  portrait.append(face, label);
  return portrait;
}
function bindStagePortrait(el, id, actor, next, instant, preservePortrait=false){
  const img = el.querySelector('img');
  const look = actor.look === 'auto' ? next.look : actor.look;
  const url = resolvePortrait(id, actor.emo, look);
  const binding = [next.sceneInstance, next.shotId, id].join(':');
  const fresh = el._stageBinding !== binding;
  if(fresh && !preservePortrait) resetStageSlot(el);
  if(preservePortrait){
    img.onerror = null;
    el.style.pointerEvents = '';
    el.style.cursor = '';
    el.onclick = null;
    el.classList.remove('active', 'dim');
  }
  if(el.classList.contains('ps-leave')){
    if(!instant) animateStageSlot(el, true, stageMotionFrame(el));
    clearPortraitLeaveTimer(el);
  }
  el._stageBinding = binding;
  el.dataset.char = id;
  el.dataset.emo = actor.emo;
  el.querySelector('.p-name').textContent = CHARS[id].short || id;
  el.classList.toggle('stage-focus', id === next.focusId);
  el.classList.toggle('stage-camera-target', id === next.camera?.target);
  el.classList.toggle('stage-listener', !!next.focusId && id !== next.focusId);
  if(id === 'sylvia' && !sylviaPortraitUnlocked()){
    el._stageRequest = null;
    el.classList.add('hidden');
    return;
  }
  const request = JSON.stringify([binding, look, url, actor.emo]);
  if(el._stageRequest === request) return;
  el._stageRequest = request;
  if(fresh && !preservePortrait) img.style.visibility = 'hidden';
  const reveal = (file)=>{
    if(el._stageRequest !== request || el._stageBinding !== binding || el.classList.contains('ps-leave')) return;
    const wasHidden = el.classList.contains('hidden');
    const fallback = el.querySelector('.stage-css-portrait');
    el.querySelector('.stage-expression-outgoing')?.remove();
    if(file){
      fallback?.remove();
      img.style.display = '';
      if(img.getAttribute('src') !== file){
        if(!wasHidden && !instant && !stageInstant() && img.naturalWidth){
          const outgoing = img.cloneNode();
          outgoing.className = 'stage-expression-outgoing';
          img.after(outgoing);
          outgoing.animate([{ opacity:1 }, { opacity:0 }], { duration:95 }).onfinish = ()=>outgoing.remove();
        }
        img.src = file;
      }
    } else {
      img.style.display = 'none';
      if(!fallback) el.appendChild(createStageFallback(id));
    }
    if(wasHidden) layoutVNPortraits(stageState);
    img.style.visibility = '';
    el.classList.remove('hidden');
    refreshStageCamera();
    window.BranchingDirector?.syncStageEmotionBadge?.(el, id, actor.emo);
    if(wasHidden && !instant && !stageInstant()) animateStageSlot(el, true);
  };
  if(url && img.getAttribute('src') === url && img.complete && img.naturalWidth > 0){
    reveal(url);
  } else {
    decodeStageImage(url).then(async ok=>{
      const normal = ok ? url : resolvePortraitFallback(id, actor.emo, look);
      reveal(ok || await decodeStageImage(normal) ? normal : null);
    });
  }
}
function stageMotionFrame(el){
  const style = getComputedStyle(el);
  return { opacity:style.opacity, translate:style.translate === 'none' ? '0px' : style.translate };
}
function animateStageSlot(el, entering, from){
  const direction = Math.sign(parseFloat(el.style.getPropertyValue('--stage-anchor')) - 50) || 0;
  const scale = Math.min(innerWidth / 1920, innerHeight / 1080);
  const still = { opacity:1, translate:'0px' };
  const edge = { opacity:0, translate:(direction * (entering ? 14 : 12) * scale) + 'px' };
  el._stageMotion?.cancel();
  return el._stageMotion = el.animate(entering ? [from || edge, still] : [from || still, edge], {
    duration:entering ? 200 : 170, easing:entering ? 'cubic-bezier(.22,1,.36,1)' : 'cubic-bezier(.4,0,1,1)', fill:'both'
  });
}
function layoutStagePortraits(slotIds){
  const root = $('portraits');
  const visible = slotIds.map(id=>$(id)).filter(el=>el?.dataset.char &&
    !el.classList.contains('hidden') && !el.classList.contains('ps-leave'));
  root.dataset.count = String(visible.length);
  visible.forEach((el, i)=>el.style.setProperty('--stage-anchor', STAGE_ANCHORS[visible.length][i] + '%'));
}
function layoutVNPortraits(next){
  const unlocked = sylviaPortraitUnlocked();
  const seats = new Set(Object.entries(next.actors)
    .filter(([id])=>id !== 'sylvia' || unlocked).map(([, actor])=>actor.seat));
  $('portraits').dataset.count = String(seats.size);
  STAGE_SEATS.filter(seat=>seats.has(seat)).forEach((seat, i)=>{
    $('p-' + seat).style.setProperty('--stage-anchor', STAGE_ANCHORS[seats.size][i] + '%');
  });
}
function retireStageSlot(el, onFinish){
  const from = stageMotionFrame(el);
  el.classList.add('ps-leave');
  el._stageRequest = null;
  const leaving = animateStageSlot(el, false, from);
  leaving.onfinish = ()=>{
    if(el._stageMotion !== leaving) return;
    resetStageSlot(el);
    onFinish?.();
  };
}
function renderStageDiff(previous, next, force=false){
  const root = $('portraits');
  if(!root) return;
  const switching = stageSurface !== 'vn';
  const reuseRoam = stageSurface === 'roam' && roamDialogActive;
  const cut = switching || previous.sceneInstance !== next.sceneInstance || previous.shotId !== next.shotId;
  const instant = force || stageInstant() || !!next.cgKey || !!stagePause;
  const camera = next.camera?.target === 'sylvia' && !sylviaPortraitUnlocked()
    ? STAGE_FULL_CAMERA : next.camera || STAGE_FULL_CAMERA;
  root.dataset.camera = camera.mode;
  const bg = $('bg');
  if(bg){
    bg.dataset.camera = camera.mode;
    bg.toggleAttribute('data-stage-instant', instant);
  }
  if(!stageCameraResizeObserver && typeof ResizeObserver === 'function'){
    stageCameraResizeObserver = new ResizeObserver(()=>refreshStageCamera());
    stageCameraResizeObserver.observe(root);
  }
  stageSurface = root.dataset.stageSurface = 'vn';
  root.classList.toggle('stage-instant', instant || cut);
  if(cut || instant) $('css-portraits').innerHTML = '';
  const bySeat = Object.entries(next.actors).sort(([,a],[,b])=>STAGE_SEATS.indexOf(a.seat)-STAGE_SEATS.indexOf(b.seat));
  stage = bySeat.map(([id,a])=>({ id, emo:a.emo, slot:a.seat, active:id === next.focusId }));
  for(const seat of STAGE_SEATS){
    const el = $('p-' + seat);
    if(!el) continue;
    const want = bySeat.find(([,a])=>a.seat === seat);
    const bound = el.dataset.char;
    const preservePortrait = reuseRoam && !!want && bound === want[0] && !el.classList.contains('ps-leave');
    if(!preservePortrait && (cut || instant && bound !== want?.[0])) resetStageSlot(el);
    if(!cut && !instant && bound && bound !== want?.[0] && !el.classList.contains('hidden') && !el.classList.contains('ps-leave')){
      retireStageSlot(el, ()=>{
        if(want && stageState === next) bindStagePortrait(el, ...want, next, false);
      });
      continue;
    }
    if(el.classList.contains('ps-leave') && bound !== want?.[0]) resetStageSlot(el);
    if(!want) { resetStageSlot(el); continue; }
    if(instant){
      el._stageMotion?.cancel();
      el._stageMotion = null;
      el.querySelector('.stage-expression-outgoing')?.remove();
      el.querySelector('img').getAnimations().forEach(animation=>animation.cancel());
    }
    bindStagePortrait(el, ...want, next, instant, preservePortrait);
  }
  layoutVNPortraits(next);
  refreshStageCamera();
}
function commitStage(next, instant){
  const previous = stageState;
  stageState = next;
  renderStageDiff(previous, next, instant);
}
function setStageExpression(id, emo, expected=stageState){
  if(expected.sceneInstance !== stageState.sceneInstance || expected.shotId !== stageState.shotId) return false;
  if(stageSurface === 'roam'){
    const p = stage.find(actor=>actor.id === id);
    if(!p) return false;
    showRoamPortrait(id, emo, p.slot, true);
    p.emo = emo;
    return true;
  }
  if(!Object.hasOwn(stageState.actors, id)) return false;
  commitStage(reduceStage(stageState, { pose:{ [id]:emo } }));
  rememberStageExpression();
  return true;
}
function applyStage(roster){
  const entries = Array.isArray(roster) ? roster.filter(Boolean) : [];
  // The AI bridge captures legacy roster requests as expression-only updates.
  if(stageAIContext){
    const actor = entries.find(p=>p.id === stageAIContext.id);
    if(actor && stageAIContext.current) setStageExpression(actor.id, actor.emo);
    return;
  }
  const focus = entries.find(p=>p.active !== false)?.id || null;
  commitStage(reduceStage(stageState, { clear:!entries.length, enter:entries, focus }));
}
function showPortrait(id, emo='normal'){
  if(!stageAIContext || stageAIContext.current) setStageExpression(id, emo);
}
function installStageAIBridge(){
  const branching = window.BranchingDirector;
  if(!branching?.applyAIOutcome) return;
  const applyOutcome = branching.applyAIOutcome;
  const capture = (event)=>{
    const target = event.target;
    const send = $('aid-send');
    if(!send || send.disabled || !$('aid-input')?.value.trim()) return;
    const click = event.type === 'click' && target.closest?.('#aid-send');
    const hotkey = event.type === 'keydown' && target.id === 'aid-input' &&
      event.ctrlKey && event.key === 'Enter' && !event.isComposing;
    if(click || hotkey) stageAIRequest = { id:$('aid-target')?.value, stage:stageState };
  };
  document.addEventListener('click', capture, true);
  document.addEventListener('keydown', capture, true);
  branching.applyAIOutcome = function(id, outcome, opts){
    const request = opts === undefined && stageAIRequest?.id === id ? stageAIRequest : null;
    if(request) stageAIRequest = null;
    const expected = request?.stage || stageState;
    stageAIContext = {
      id, current:expected.sceneInstance === stageState.sceneInstance && expected.shotId === stageState.shotId
    };
    try { return applyOutcome.call(this, id, outcome, opts); }
    finally {
      stageAIContext = null;
      // The legacy callback also updates badge attributes. Reconcile them from the current shot.
      const emo = stage.find(p=>p.id === id)?.emo;
      if(emo) for(const slot of PORTRAIT_SLOTS){
        const el = $(slot);
        if(el?.dataset.char === id && !el.classList.contains('ps-leave')) branching.syncStageEmotionBadge(el, id, emo);
      }
    }
  };
}

function attachPortraitFallback(img, el, charId, emotion, active, onMissingAll){
  img.onerror = ()=>{
    const failedSrc = img.getAttribute('src') || '';
    if(failedSrc) FAILED_PORTRAIT_URLS.add(failedSrc);
    const fb = resolvePortraitFallback(charId, emotion);
    if(fb && fb !== failedSrc && !FAILED_PORTRAIT_URLS.has(fb)){
      img.onerror = ()=>{
        FAILED_PORTRAIT_URLS.add(fb);
        if(typeof onMissingAll === 'function') onMissingAll();
      };
      img.src = fb;
      if(el && typeof BranchingDirector !== 'undefined' && BranchingDirector.syncStageEmotionBadge){
        BranchingDirector.syncStageEmotionBadge(el, charId, emotion || 'normal');
      }
      return;
    }
    if(typeof onMissingAll === 'function') onMissingAll();
  };
}
function layoutRoamPortraits(){
  layoutStagePortraits(stage.map(actor=>'p-' + actor.slot));
}
function showRoamPortrait(charId, emotion='normal', slot='center', active=true){
  const emo = emotion || 'normal';
  const el = $('p-' + slot);
  if(!el) return;
  const wasLeaving = el.classList.contains('ps-leave');
  if(wasLeaving) animateStageSlot(el, true, stageMotionFrame(el));
  clearPortraitLeaveTimer(el);
  const img = el.querySelector('img');
  el.dataset.char = charId;
  if(charId === 'sylvia' && !sylviaPortraitUnlocked()){
    el.classList.add('hidden');
    return;
  }
  el.dataset.emo = emo;
  el._stageRequest = null;
  el._stageBinding = null;
  img.style.visibility = '';
  el.classList.remove('hidden', 'ps-enter', 'stage-focus', 'stage-listener', 'stage-camera-target');
  el.classList.toggle('active', active);
  el.classList.toggle('dim', !active);
  el.querySelector('.p-name').textContent = CHARS[charId]?.short || charId;
  const file = resolvePortrait(charId, emo);
  const fallback = ()=>{
    img.style.display = 'none';
    const previous = el.querySelector('.stage-css-portrait');
    if(previous){
      previous.classList.toggle('dim', !active);
      return;
    }
    const portrait = createStageFallback(charId);
    portrait.classList.toggle('dim', !active);
    if(S.freeRoam){
      portrait.onclick = e=>{
        e.stopPropagation();
        if(!S.freeRoam) return;
        sfx('click');
        talkTo(charId);
      };
    }
    el.appendChild(portrait);
  };
  if(!file){
    img.onerror = null;
    fallback();
  } else if(img.getAttribute('src') !== file || img.style.display === 'none' || !img.onerror){
    el.querySelector('.stage-css-portrait')?.remove();
    img.style.display = '';
    attachPortraitFallback(img, el, charId, emo, active, fallback);
    if(img.getAttribute('src') !== file) img.src = file;
  }
  window.BranchingDirector?.syncStageEmotionBadge?.(el, charId, emo);
}
function renderRoamPortraits(ids, bindClick){
  // Keep surviving actors in relative order and use the same seats in roam dialogue.
  const retained = stage.filter(actor=>ids.includes(actor.id)).map(actor=>actor.id);
  const order = [...retained, ...ids.filter(id=>!retained.includes(id))];
  const seats = [[], ['center'], ['left', 'right'], ['left', 'center', 'right'], STAGE_SEATS][order.length];
  for(const actor of stage){
    if(order[seats.indexOf(actor.slot)] === actor.id) continue;
    const el = $('p-' + actor.slot);
    if(seats.includes(actor.slot) || el.classList.contains('hidden') || stageInstant()) resetStageSlot(el);
    else if(!el.classList.contains('ps-leave')){
      el.style.pointerEvents = 'none';
      retireStageSlot(el);
    }
  }
  stage = order.map((id, i)=>({ id, slot:seats[i], emo:'normal', active:true }));
  for(const actor of stage){
    const el = $('p-' + actor.slot);
    if(el.dataset.char !== actor.id) resetStageSlot(el);
    showRoamPortrait(actor.id, actor.emo, actor.slot, true);
    bindClick(el, actor.id);
  }
  layoutRoamPortraits();
}
function setSpeaker(name, charId){
  const sp=$('speaker');
  if(name){ sp.textContent=name; sp.classList.remove('hidden'); }
  else sp.classList.add('hidden');
  const tb=$('tb-speaker'); if(!tb) return;
  const img=$('tb-speaker-img'), nm=$('tb-speaker-name'), box=$('text-box');
  if(name){
    tb.classList.remove('hidden');
    nm.textContent = name;
    let id = charId || speakerIdFromName(name);
    const src = id ? resolvePortrait(id, 'normal') : null;
    if(src){
      attachPortraitFallback(img, null, id, 'normal', true, ()=>{
        img.removeAttribute('src');
        img.style.display = 'none';
        img.style.opacity = '0';
        if(box) box.classList.remove('has-cameo');
      });
      img.src = src;
      img.style.display = '';
      img.style.opacity = '1';
    } else {
      img.onerror = null;
      img.removeAttribute('src');
      img.style.display = 'none';
      img.style.opacity = '0';
    }
    const trimName = String(name).trim();
    const isMystery = /^[？?]+$/.test(trimName) || trimName === '???';
    let onStage = stageSurface === 'vn' && id && Object.hasOwn(stageState.actors,id) &&
      (id !== 'sylvia' || sylviaPortraitUnlocked());
    try{
      const visibleSlots = document.querySelectorAll('#portraits .p-slot:not(.hidden):not(.ps-leave)');
      if(id){
        visibleSlots.forEach(s => { if(s.getAttribute('data-char') === id) onStage = true; });
      }
      if(isMystery && visibleSlots.length > 0) onStage = true;
    }catch(e){}
    tb.classList.toggle('stage-dup', !!onStage);
    tb.classList.toggle('is-mystery', isMystery);
    if(box) box.classList.toggle('has-cameo', !!(src && !onStage && !isMystery));
  } else {
    tb.classList.add('hidden');
    tb.classList.remove('stage-dup', 'is-mystery');
    if(box) box.classList.remove('has-cameo');
  }
}
// 名字 → 角色 id（用于小胸像）
function speakerIdFromName(name){
  if(!name) return null;
  const map = {'希尔维亚':'sylvia','渔':'sylvia','眷寒渔':'sylvia','贝阿特丽丝':'beatrice','贝蒂':'beatrice','爱丽丝':'alice','索菲亚':'sophia','克劳德':'claude'};
  if(map[name]) return map[name];
  // 其余角色按 CHARS.short / CHARS.name 反查
  for(const id in CHARS){ if(CHARS[id].short===name || CHARS[id].name===name) return id; }
  return null;
}

// ========== TEXT ENGINE ==========
var lineCB = null;
var typeDoneCB = null;
var lineGen = 0;
var awaitingChoice = false;
var afterPick = null; // 勇者之赐选卡后，继续播放的剩余台词 {rest, done}
var roamPromptDone = null; // 自由探索提示关闭后执行

// 自由探索提示与剧情打字机共用一个对话框；每次切换模式必须清掉旧推进状态，
// 否则右下角三角会被残留的 lineCB 当成普通剧情点击，季度剧情门控就不会执行。
function resetDialogAdvanceState(){
  if(stagePause?.phase !== 'covered') cancelStagePause();
  clearInterval(typeTimer);
  typing = false;
  lineCB = null;
  typeDoneCB = null;
  fullText = '';
  textIdx = 0;
  window.VNUx?.clearCurrentLine?.();
}

// 按完整文本估算实际显示行数；无底部 UI 时依 1—3 行垂直居中
function setDialogRows(str){
  const tb=$('text-box'), text=$('text');
  if(!tb || !text) return 1;
  tb.classList.remove('dialog-rows-1','dialog-rows-2','dialog-rows-3','dialog-rows-4');
  const raw=String(str ?? '');
  tb._lastDialogStr = raw;
  let rows=Math.max(1, raw.split('\n').length);
  try{
    const cs=getComputedStyle(text);
    const padL=parseFloat(cs.paddingLeft)||0;
    const padR=parseFloat(cs.paddingRight)||0;
    const width=Math.max(0, text.clientWidth - padL - padR);
    if(width>0){
      const probe=document.createElement('div');
      probe.style.position='absolute';
      probe.style.visibility='hidden';
      probe.style.pointerEvents='none';
      probe.style.margin='0';
      probe.style.padding='0';
      probe.style.border='0';
      probe.style.width=width+'px';
      probe.style.fontFamily=cs.fontFamily;
      probe.style.fontSize=cs.fontSize;
      probe.style.fontWeight=cs.fontWeight;
      probe.style.letterSpacing=cs.letterSpacing;
      probe.style.lineHeight=cs.lineHeight;
      probe.style.whiteSpace='pre-wrap';
      probe.style.wordBreak='break-word';
      probe.textContent=raw;
      tb.appendChild(probe);
      const lh=parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize)||24)*1.55;
      const rectH = probe.getBoundingClientRect ? probe.getBoundingClientRect().height : 0;
      const h = rectH > 0 ? rectH : probe.scrollHeight;
      if(h > 0 && lh > 0){
        rows = Math.max(rows, Math.max(1, Math.min(3, Math.ceil((h - 2) / lh))));
      }
      probe.remove();
    }
  }catch(e){}
  rows=clamp(rows,1,3);
  tb.classList.add('dialog-rows-'+rows);
  return rows;
}
let _dialogRowsResizeTimer = null;
if(typeof window !== 'undefined' && typeof window.addEventListener === 'function'){
  window.addEventListener('resize', ()=>{
    if(_dialogRowsResizeTimer) clearTimeout(_dialogRowsResizeTimer);
    _dialogRowsResizeTimer = setTimeout(()=>{
      _dialogRowsResizeTimer = null;
      if(S && S.freeRoam && typeof renderHotspots === 'function'){
        renderHotspots();
      }
      const tb = $('text-box'), tx = $('text');
      if(!tb || !tx || tb.classList.contains('dialog-hidden')) return;
      if(!tx.textContent || !tx.textContent.trim()) return;
      const src = typeof tb._lastDialogStr === 'string' && tb._lastDialogStr ? tb._lastDialogStr : (fullText || tx.textContent);
      if(src) setDialogRows(src);
    }, 120);
  });
}

const BACKLOG_LOG = [];
function recordBacklog(spk, txt){
  const t = String(txt || '').trim();
  if(!t || t === '请选择：') return;
  const s = spk ? String(spk).trim() : '';
  const prev = BACKLOG_LOG[BACKLOG_LOG.length - 1];
  if(prev && prev.spk === s && prev.txt === t) return;
  BACKLOG_LOG.push({ spk: s, txt: t });
  if(BACKLOG_LOG.length > 160) BACKLOG_LOG.shift();
}
function openBacklog(){
  if(typeof VNUx !== 'undefined' && typeof VNUx.openBacklogModal === 'function'){
    VNUx.openBacklogModal();
    return;
  }
  const bo = $('backlog-overlay');
  const body = $('backlog-body');
  if(!bo || !body) return;
  if(!BACKLOG_LOG.length){
    body.innerHTML = '<p style="opacity:.68;padding:12px 4px">尚未记录台词。进入剧情后可在此随时回顾最近 160 条对白与旁白。</p>';
  } else {
    body.innerHTML = BACKLOG_LOG.map(item => `
      <div class="backlog-entry${item.spk ? ' has-spk' : ''}">
        ${item.spk ? `<div class="backlog-spk">${escapeText(item.spk)}</div>` : ''}
        <div class="backlog-txt">${escapeText(item.txt)}</div>
      </div>
    `).join('');
  }
  show(bo, 1);
  try{
    const sc = bo.querySelector('.modal-scroll');
    if(sc) sc.scrollTop = sc.scrollHeight;
  }catch(e){}
  sfx('modal_open');
}

let currentTypeSpeed = 'normal'; // 'slow' | 'normal' | 'fast' | 'instant'
function setTypeSpeed(mode){
  const valid = ['slow','normal','fast','instant'];
  currentTypeSpeed = valid.includes(mode) ? mode : 'normal';
  return currentTypeSpeed;
}
function getTypeSpeed(){ return currentTypeSpeed; }
function typeSpeedParams(){
  if(currentTypeSpeed === 'slow') return { step: 1, ms: 26 };
  if(currentTypeSpeed === 'fast') return { step: 4, ms: 12 };
  if(currentTypeSpeed === 'instant') return { step: 9999, ms: 0 };
  return { step: 2, ms: 16 };
}
function notifyVNUxLineComplete(){
  if(typeof VNUx !== 'undefined' && VNUx.onLineComplete){
    try { VNUx.onLineComplete({ sceneId: currentScene || '', text: fullText || '', awaitingChoice: !!awaitingChoice, freeRoam: !!S.freeRoam }); } catch(e){}
  }
}

function typeText(str, cb){
  const box = $('text');
  fullText = String(str ?? '');
  const curTbSpk = ($('tb-speaker') && !$('tb-speaker').classList.contains('hidden') && $('tb-speaker-name'))
    ? $('tb-speaker-name').textContent
    : '';
  recordBacklog(curTbSpk, fullText);
  setDialogRows(fullText);
  textIdx = 0;
  typing = true;
  typeDoneCB = cb || null;
  lineCB = null; // IMPORTANT: never auto-advance; only arm after click finishes type
  box.innerHTML = '';
  clearInterval(typeTimer);
  const finishTyping = ()=>{
    clearInterval(typeTimer);
    typing = false;
    box.innerHTML = escapeText(fullText);
    lineCB = ()=>{
      const c = typeDoneCB;
      typeDoneCB = null;
      lineCB = null;
      if(c) c();
    };
    notifyVNUxLineComplete();
  };
  if(!fullText || currentTypeSpeed === 'instant'){
    finishTyping();
    return;
  }
  const sp = typeSpeedParams();
  // reveal gradually; when finished STAY until user clicks
  typeTimer = setInterval(()=>{
    if(textIdx >= fullText.length){
      finishTyping();
      return;
    }
    textIdx = Math.min(fullText.length, textIdx + sp.step);
    box.innerHTML = escapeText(fullText.slice(0, textIdx));
    if(box.parentElement) box.parentElement.scrollTop = box.parentElement.scrollHeight;
  }, sp.ms);
}

function escapeText(s){
  return String(s)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/\n/g,'<br>');
}

function skipType(){
  if(!typing) return false;
  clearInterval(typeTimer);
  typing = false;
  $('text').innerHTML = escapeText(fullText);
  // Arm continue on NEXT click — do not auto-run next line
  lineCB = ()=>{
    const c = typeDoneCB;
    typeDoneCB = null;
    lineCB = null;
    if(c) c();
  };
  notifyVNUxLineComplete();
  return true;
}

function advanceDialog(){
  if(awaitingChoice) return;
  const isAutoOrSkip = !!(typeof window !== 'undefined' && window.VNUx && (
    (typeof window.VNUx.isAutoMode === 'function' && window.VNUx.isAutoMode()) ||
    (typeof window.VNUx.isSkipMode === 'function' && window.VNUx.isSkipMode())
  ));
  // If still typing: complete the line only (stay on this message) — 绝不中断当前语音
  if(typing){
    if(!isAutoOrSkip) sfx('ui_tick', { gain: 0.42 });
    skipType();
    return;
  }
  // Message fully shown: go next
  if(lineCB){
    if(typeof window !== 'undefined' && window.VoiceEngine && typeof window.VoiceEngine.shouldInterruptOnAdvance === 'function' && window.VoiceEngine.shouldInterruptOnAdvance()){
      window.VoiceEngine.stop({ reason: 'advance' });
    }
    if(!isAutoOrSkip) sfx('ui_tick', { gain: 0.46 });
    window.VNUx?.onLineAdvance?.();
    const fn = lineCB;
    lineCB = null;
    try { fn(); } catch(err){ console.error('lineCB error', err); enterFreeRoam({ deferGreeting: true }); }
  }
}

function collectNextVoicePrefetch(list, startIdx, sceneId){
  const out = [];
  if(!Array.isArray(list)) return out;
  for(let k = startIdx; k < list.length && out.length < 2; k++){
    const item = list[k];
    if(!item || item.voice === false) continue;
    if(typeof item === 'string'){
      out.push({ sceneId, charId: null, speaker: null, text: item });
      continue;
    }
    if(typeof item === 'object' && typeof item.text === 'string' && item.text){
      out.push({
        sceneId,
        charId: legacyVoiceActor(item),
        speaker: item.speaker || null,
        text: item.text,
        explicitVoice: item.voice || null
      });
    }
  }
  return out;
}

function triggerLineVoice(L, list, nextIdx){
  if(L?.voice === false) return null;
  const ve = (typeof window !== 'undefined' && window.VoiceEngine) ? window.VoiceEngine : null;
  if(!ve) return null;
  const text = typeof L === 'string' ? L : (L && typeof L.text === 'string' ? L.text : '');
  if(!text) return null;
  if(typeof L === 'object' && L && L._voiceKind === 'roam_talk'){
    const rawChar = L.ch || curSpeakerId || null;
    const resolved = ve.resolveCharId ? ve.resolveCharId(rawChar, L.speaker || '', 'roam') : (rawChar || '');
    const vid = resolved ? ve.makeInteractiveKey('roam_talk', resolved, text) : '';
    if(resolved && typeof ve.playInteractive === 'function'){
      ve.playInteractive('roam_talk', resolved, text, { speaker: L.speaker || '', updateReplaySlot: true, ignoreSkip: false });
    }
    return vid || null;
  }
  const scId = currentScene || 'roam';
  const isObj = !!(L && typeof L === 'object');
  const hasSpk = isObj && !!(L.ch || L.speaker || L.voice);
  const rawChar = isObj ? L.voiceActor ?? legacyVoiceActor(L) ?? (hasSpk ? curSpeakerId : null) : null;
  const rawSpk = isObj ? (L.speaker || null) : null;
  const resolved = ve.resolveCharId ? ve.resolveCharId(rawChar, rawSpk, scId) : (rawChar || '');
  const explicitVoice = isObj && L.voice ? L.voice : null;
  const storyVoiceId = explicitVoice || (typeof ve.makeStoryKey === 'function' ? ve.makeStoryKey(scId, resolved || 'narrator', text) : '');
  const upcoming = collectNextVoicePrefetch(list, nextIdx, scId);

  // 若主线 story key 未在清单命中，回退查询 branch 支线键（兼容 branching-director 独立支线与蝴蝶效应行）
  if(!explicitVoice && resolved && storyVoiceId && typeof ve.hasVoice === 'function' && !ve.hasVoice(storyVoiceId) && typeof ve.makeInteractiveKey === 'function'){
    const branchVoiceId = ve.makeInteractiveKey('branch', resolved, text);
    if(branchVoiceId && ve.hasVoice(branchVoiceId)){
      if(typeof ve.playStoryLine === 'function'){
        ve.playStoryLine({
          sceneId: scId,
          charId: resolved,
          speaker: rawSpk,
          text,
          explicitVoice: branchVoiceId,
          nextLines: upcoming
        });
      }
      return branchVoiceId;
    }
  }

  if(typeof ve.playStoryLine === 'function'){
    ve.playStoryLine({
      sceneId: scId,
      charId: rawChar,
      speaker: rawSpk,
      text,
      explicitVoice,
      nextLines: upcoming
    });
  }
  return storyVoiceId || null;
}

function applyLineEffects(L){
  // BGM and gameplay effects run only on live beats.
  if(L.bgm === 'none' || L.bgm === 'silence'){
    bgmSceneStart('none', { fadeOutMs: 450 });
  } else if(L.bgm){
    bgmSceneStart(L.bgm);
  }
  if(L.sfx) sfx(L.sfx);
  if(L.flag) flag(L.flag, L.flagV !== undefined ? L.flagV : true);
  if(L.love) love(L.love, L.loveD||1);
  if(L.know) know(L.know, L.knowD||5);
  if(L.exp) addExp(L.exp);
  if(L.task) doneTask(L.task);
  if(L.ach) ach(L.ach);
  if(L.item) addItem(L.item);
  const money = L.money ?? WalletEconomy.legacy(L.gold || 0); // Deprecated: gold 使用旧点数。
  if(money > 0) WalletEconomy.earn(money, 'line_effect');
  else if(money < 0) WalletEconomy.spendClamp(-money, 'line_effect');
  if(L.st) S.st = clamp(S.st + L.st, 0, S.mst);
  if(L.hp) S.hp = clamp(S.hp + L.hp, 0, S.mhp);
  if(L.mp) S.mp = clamp(S.mp + L.mp, 0, S.mmp);
  if(L.unlock){
    (Array.isArray(L.unlock)?L.unlock:[L.unlock]).forEach(u=>{ if(LOCS[u]) LOCS[u].unlock = true; });
  }
  if(L.phase) S.phase = L.phase;
  updateHUD();
  syncStageChromeMode();
}

function clearRoamDialogForTransition(){
  const wasRoamDialog = !!roamDialogActive;
  roamDialogActive = false;
  if(typeof document !== 'undefined' && document.body){
    document.body.classList.remove('roam-dialog');
    if(wasRoamDialog) document.body.classList.remove('roam');
  }
  if(wasRoamDialog){
    $('portraits')?.classList.remove('roam-npc');
    show('action-bar', 0);
    syncStageChromeMode();
  }
}

function playLines(lines, done, opts){
  if(stagePause?.phase !== 'covered') cancelStagePause();
  const gen = ++lineGen;
  const list = Array.isArray(lines) ? lines : [];
  const startIdx = (opts && Number.isFinite(opts.startIdx)) ? Math.max(0, Math.min(Math.floor(opts.startIdx), list.length)) : 0;
  const baseIdx = (opts && Number.isFinite(opts.baseIdx)) ? Math.max(0, Math.floor(opts.baseIdx)) : 0;
  const trackSceneIdx = !!(opts && opts.trackSceneIdx);
  const route = opts?.route ?? (trackSceneIdx ? [] : null);
  const continuation = opts?.continuation || (!route && !done ? captureStageContinuation(list) : null);
  const restored = opts?.restored;
  let instant = !!opts?.instantFirst || !!restored;
  let pendingStage = stageState;
  let i = startIdx;
  let pausedIdx = -1;
  const keepRoamStage = !!(((opts && opts.roamDialog) || S.freeRoam || roamDialogActive) && !currentScene && !storyChain);
  S.freeRoam = false;
  roamDialogActive = keepRoamStage;
  awaitingChoice = false;
  setAwaitingChoiceUI(false);
  roamPromptDone = null;
  show('hotspots', 0);
  const dialogBox = $('text-box');
  setDialogHidden(false);
  if(dialogBox){
    dialogBox.classList.remove('season-flavor');
    dialogBox.removeAttribute('data-roam-prompt');
    dialogBox.removeAttribute('data-greeting-char');
  }
  if(keepRoamStage){
    document.body.classList.add('roam', 'roam-dialog');
    $('portraits')?.classList.add('roam-npc');
  } else {
    show('action-bar', 0);
    const _curSc = currentScene ? SCENES[currentScene] : null;
    if(!(_curSc && _curSc.loc)) show('loc-bar', 0);
    document.body.classList.remove('roam', 'roam-dialog');   // 剧情：恢复完整高度对话框
    $('portraits')?.classList.remove('roam-npc');
  }
  const ch = $('choices'); if(ch) ch.innerHTML = '';
  if(stageSurface === 'roam'){
    const next = createStageState({
      sceneInstance:'roam-dialog:' + ++stageInstance, bgKey:S.bg, loc:S.loc, mode:'subjective'
    });
    const actors = keepRoamStage ? stage : [];
    commitStage(reduceStage(next, { enter:actors }), true);
    pendingStage = stageState;
  }
  syncStageChromeMode();
  syncRaisingHubSafe();
  lineCB = null;

  function flushStage(){
    if(pendingStage === stageState) return;
    const previous = stageState;
    commitStage(pendingStage, instant);
    stageVisualState(previous, pendingStage, instant || !!stagePause);
  }

  function finish(){
    if(gen !== lineGen) return;
    lineCB = null;
    awaitingChoice = false;
    setAwaitingChoiceUI(false);
    if(typeof done === 'function'){
      try { done(); } catch(e){ console.error(e); enterFreeRoam({ deferGreeting: true }); }
    } else if(!S.freeRoam){
      // never leave the player with a dead text box
      enterFreeRoam({ deferGreeting: true });
    }
  }

  function next(cues=[]){
    if(gen !== lineGen) return;
    pendingStage = stageState;
    lineCB = null;
    awaitingChoice = false;
    setAwaitingChoiceUI(false);
    const applyCues = (speakerId=null, displayed=false)=>{
      let camera;
      for(const cue of cues){
        const command = normalizeStageLine(cue, pendingStage, currentScene);
        const shot = pendingStage.shotId;
        pendingStage = reduceStage(pendingStage, { ...command, protectedSpeakerId:speakerId,
          entryBeat:pendingStage.beat + Number(displayed) });
        if(pendingStage.shotId !== shot || command.clear) camera = undefined;
        if(command.camera !== undefined) camera = command.camera;
      }
      cues.length = 0;
      return camera;
    };

    while(i < list.length){
      const curIdx = i;
      let L = list[i++];

      if(typeof L === 'string') L = { text:L };
      if(!L || typeof L !== 'object') continue;

      const replay = !!restored && curIdx === startIdx;
      const applyEffects = !replay && !(opts?.skipFirstEffects && curIdx === startIdx);
      if(!replay && pausedIdx !== curIdx && typeof L.if === 'function'){
        let ok = true;
        try { ok = !!L.if(); } catch(e){ console.error('line.if', e); }
        if(!ok) continue;
      }
      const isCue = L.stage && Object.keys(L).every(key=>key === 'stage' || key === 'kind' || key === 'if');
      const skipChapterCard = !!L.card && window.VNUx?.isSkipMode?.();
      if(!replay && !instant && (!stageInstant() || skipChapterCard) && !stagePause && pausedIdx !== curIdx){
        const preview = cues.reduce((state, cue)=>reduceStage(state, normalizeStageLine(cue, state, currentScene)), pendingStage);
        const pov = normalizeStageLine(L, preview, currentScene).povId;
        const pause = stagePauseSpec(L, pov !== pendingStage.povId, pov, list[i]);
        if(pause){
          const queued = cues.slice();
          pausedIdx = curIdx;
          beginStagePause(pause, ()=>{
            if(gen !== lineGen) { cancelStagePause(); return; }
            i = curIdx;
            next(queued);
          });
          return;
        }
      }
      if(!replay && isCue){
        cues.push(L);
        continue;
      }
      if(replay){
        L = { ...L, ...restored, text:restored.text };
      } else {
        // Legacy imperative cues run before this line's declarative stage command.
        if(applyEffects && typeof L.do === 'function'){
          applyCues();
          flushStage();
          try { L.do(); } catch(e){ console.error('line.do', e); }
          if(gen !== lineGen) return;
          pendingStage = stageState;
        }
        if(typeof L.text === 'function'){
          let t = '';
          try { t = L.text(); } catch(e){ console.error('line.text', e); }
          L = { ...L, text:t };
        }
        let cueCg = null;
        let cueCamera;
        if(cues.length){
          const dialogue = normalizeStageLine(L, pendingStage, currentScene);
          const previousCg = pendingStage.cgKey;
          cueCamera = applyCues(dialogue.speakerId, dialogue.displayed);
          if(pendingStage.cgKey !== previousCg) cueCg = pendingStage.cgKey;
        }
        const command = normalizeStageLine(L, pendingStage, currentScene, !!cueCg);
        const shot = pendingStage.shotId;
        pendingStage = reduceStage(pendingStage, command);
        if(command.camera === undefined && cueCamera !== undefined && pendingStage.shotId === shot && !command.clear){
          pendingStage = reduceStage(pendingStage, { camera:cueCamera });
        }
        if(L.ch && !L.speaker && CHARS[L.ch] && !(command.legacy && Array.isArray(L.portraits))){
          L = { ...L, speaker:CHARS[L.ch].short };
        }
        if(L.kind === 'talk' && !L.speaker && command.speakerId){
          L = { ...L, speaker:CHARS[command.speakerId]?.short || command.speakerId };
        }
      }
      const display = !!(L.text || L.choices || L.battle || L.freeRoam || L.goto || L.pickTier != null ||
        L.cg && L.cg !== 'end' || pendingStage.cgKey && L.stage?.cg);
      if(display){
        flushStage();
        instant = false;
        curSpeakerId = stageState.speakerId;
        rememberStageBeat(L, baseIdx + curIdx, route, continuation);
      }
      if(display && stagePause?.phase === 'covered' && !L.goto){
        revealStagePause(()=>{
          if(gen === lineGen && !present(L, curIdx, applyEffects)) next();
        });
        return;
      }
      if(present(L, curIdx, applyEffects)) return;
    }

    applyCues();
    flushStage();
    if(stagePause?.phase === 'covered') revealStagePause(finish);
    else finish();
  }

  function present(L, curIdx, applyEffects){
    if(applyEffects) applyLineEffects(L);

    // ===== CG 演出：全屏图 + 彩色台词 + 点击推进 =====
    {
      const cg = L.stage?.cg ?? L.cg;
      if((cg && cg !== 'end') || stageState.cgKey && !L.choices && !L.card && !L.freeRoam && !!L.text && !L.cg){
        clearRoamDialogForTransition();
        const isNarr = !stageState.speakerId && !L.speaker;
        const spk = L.speaker || (curSpeakerId ? CHARS[curSpeakerId]?.short : null);
        const cgVoiceId = triggerLineVoice(L, list, i);
        if(typeof VNUx!=='undefined'&&VNUx.recordLine) VNUx.recordLine({ speaker: spk, charId: L.ch || curSpeakerId, text: L.text || '', kind: 'cg', voiceId: cgVoiceId });
        const goNextAfterCg = ()=>{
          if(typeof window !== 'undefined' && window.VoiceEngine && typeof window.VoiceEngine.shouldInterruptOnAdvance === 'function' && window.VoiceEngine.shouldInterruptOnAdvance()){
            window.VoiceEngine.stop({ reason: 'advance' });
          }
          if(gen===lineGen){
            window.VNUx?.onLineAdvance?.();
            next();
          }
        };
        cgTextType(spk, L.text || '', isNarr, ()=>{   // 打字完成后的回调
          if(gen!==lineGen) return;
          $('cg-screen').onclick = ()=>{ $('cg-screen').onclick=null; goNextAfterCg(); };
        });
        // 打字过程中点击：立刻补全整句（不推进、不停语音），等再次点击才推进
        const cgAdvance = ()=>{
          if(cgTyping){
            cgTyping=false;
            $('cg-screen').onclick = null;
            // 立即显示完整台词并进入“点一下推进”状态
            const box=$('cg-text');
            box.innerHTML = cgSpeakerHtml + cgLineHtml;
            $('cg-screen').onclick = ()=>{ $('cg-screen').onclick=null; goNextAfterCg(); };
            return;
          }
          $('cg-screen').onclick = null;
          goNextAfterCg();
        };
        $('cg-screen').onclick = cgAdvance;
        return true;
      }
    }
    // cg:'end' 时继续走下面的普通文本渲染

    if(L.choices){
      awaitingChoice = true;
      setAwaitingChoiceUI(true);
      setSpeaker(L.speaker||null, curSpeakerId);
      const choiceVoiceId = L.text ? triggerLineVoice(L, list, i) : null;
      if(typeof VNUx!=='undefined'&&VNUx.recordLine&&L.text) VNUx.recordLine({ speaker: L.speaker||null, charId: (L.ch || L.speaker) ? (L.ch || curSpeakerId) : null, text: L.text, voiceId: choiceVoiceId });
      clearInterval(typeTimer);
      typing = false;
      typeDoneCB = null;
      lineCB = null;
      fullText = String(L.text || '请选择：');
      setDialogRows(fullText);
      $('text').innerHTML = escapeText(fullText);
      const rest = list.slice(i);
      const restBaseIdx = baseIdx + i;
      const resumeRest = (rest.length || done) ? ()=>{
        if(rest.length) playLines(rest, done, { baseIdx:restBaseIdx, trackSceneIdx, route });
        else if(done) done();
      } : null;
      const rawChoices = typeof L.choices === 'function' ? L.choices() : (L.choices || []);
      const wrappedChoices = (Array.isArray(rawChoices) ? rawChoices : []).map((c, choice)=>{
        if(!c || c.goto) return c;
        if(c.lines) return { ...c, done:c.done || resumeRest, stageRoute:route && [...route, { line:baseIdx + curIdx, choice }] };
        if(c.done || !resumeRest) return c;
        return Object.assign({}, c, {
          done: ()=>{
            if(S.freeRoam || typing || lineCB || awaitingChoice) return;
            if($('pick-screen') && !$('pick-screen').classList.contains('hidden')) return;
            if($('battle-screen') && !$('battle-screen').classList.contains('hidden')) return;
            if($('duel-screen') && !$('duel-screen').classList.contains('hidden')) return;
            resumeRest();
          }
        });
      });
      showChoices(wrappedChoices, resumeRest || (()=>{}));
      return true;
    }

    if(L.goto){ runScene(L.goto); return true; }

    if(L.freeRoam){
      if(L.text){
        setSpeaker(L.speaker||null, curSpeakerId);
        const roamVoiceId = triggerLineVoice(L, list, i);
        if(typeof VNUx!=='undefined'&&VNUx.recordLine) VNUx.recordLine({ speaker: L.speaker||null, charId: curSpeakerId, text: L.text, voiceId: roamVoiceId });
        typeText(L.text, ()=>{
          if(gen !== lineGen) return;
          enterFreeRoam({ deferGreeting: true });
        });
      } else {
        enterFreeRoam({ deferGreeting: true });
      }
      return true;
    }

    if(L.pickTier != null){
      // 该等阶的「勇者之赐」已经选过：直接跳过，不要卡住剧情
      if(S.picksDone.includes(L.pickTier)) return false;
      clearRoamDialogForTransition();
      flag('resume_after_pick', 1);
      // 选卡结束后，继续播放本场景剩下的台词
      afterPick = { rest:list.slice(i), done, baseIdx:baseIdx + i, trackSceneIdx, route };
      triggerBraveGift(L.pickTier);
      return true;
    }

    if(L.battle){
      clearRoamDialogForTransition();
      startBattle(Object.assign({ fullRestore: true }, L.battle), ()=>{ if(gen===lineGen) next(); }); // 主线剧情战默认回满（显式 fullRestore:false 可覆盖）
      return true;
    }

    // text line
    if(L.text){
      setSpeaker(L.speaker||null, curSpeakerId);
      const lineVoiceId = triggerLineVoice(L, list, i);
      if(typeof VNUx!=='undefined'&&VNUx.recordLine) VNUx.recordLine({ speaker: L.speaker||null, charId: curSpeakerId, text: L.text, voiceId: lineVoiceId });
      typeText(L.text, ()=>{ if(gen===lineGen) next(); });
      return true;
    }

    return false;
  }

  next();
}

function showChoices(choices, onEmpty){
  const box = $('choices');
  box.innerHTML = '';
  awaitingChoice = true;
  setAwaitingChoiceUI(true);
  let list = [];
  try { list = typeof choices === 'function' ? choices() : (choices || []); }
  catch(e){ console.error(e); list = []; }
  if(!Array.isArray(list)) list = [];

  const visible = list.filter(c=> c && (!c.if || c.if()));
  if(!visible.length){
    awaitingChoice = false;
    setAwaitingChoiceUI(false);
    if(onEmpty) onEmpty();
    else enterFreeRoam({ deferGreeting: true });
    return;
  }

  visible.forEach(c=>{
    const b = document.createElement('button');
    b.className = 'choice' + (c.cls ? (' '+c.cls) : '');
    let reason = c.reason || '';
    if(typeof c.disabled === 'function') c = Object.assign({}, c, {disabled: c.disabled()});
    b.innerHTML = c.text + (reason && c.disabled ? `<span class="reason">${reason}</span>` : (reason && !c.disabled ? '' : (c.disabled && reason ? `<span class="reason">${reason}</span>`:'')));
    if(c.disabled){
      b.disabled = true;
      if(reason) b.innerHTML = c.text + `<span class="reason">${reason}</span>`;
    }
    b.onclick = ()=>{
      if(b.disabled) return;
      sfx('click');
      if(typeof VNUx!=='undefined'&&VNUx.recordChoice) VNUx.recordChoice(c.text);
      awaitingChoice = false;
      setAwaitingChoiceUI(false);
      box.innerHTML = '';
      try {
        if(c.lines){ if(c.do) c.do(); playLines(c.lines, c.done, { route:c.stageRoute }); return; }
        if(c.goto){ if(c.do) c.do(); runScene(c.goto); return; }
        if(c.do) c.do();
        if(c.done){ c.done(); return; }
        // do() 可能已 enterFreeRoam / runScene / playLines；稍晚仅在仍卡住时兜底
        const genAtClick = lineGen;
        setTimeout(()=>{
          if(lineGen !== genAtClick) return; // 已开启新对话流
          if(S.freeRoam) return;
          if(typing || lineCB || awaitingChoice) return;
          if($('pick-screen') && !$('pick-screen').classList.contains('hidden')) return;
          if($('battle-screen') && !$('battle-screen').classList.contains('hidden')) return;
          if($('duel-screen') && !$('duel-screen').classList.contains('hidden')) return;
          if($('ai-drawer') && !$('ai-drawer').classList.contains('hidden')) return;
          if($('choices').children.length) return;
          enterFreeRoam({ deferGreeting: true });
        }, 100);
      } catch(err){
        console.error('choice error', err);
        enterFreeRoam({ deferGreeting: true });
      }
    };
    box.appendChild(b);
  });
}

// click text box / stage to advance
function dismissRoamPrompt(){
  const tb=$('text-box');
  if(!tb || !S.freeRoam || !tb.hasAttribute('data-roam-prompt') || typing || awaitingChoice) return false;
  sfx('ui_tick', { gain: 0.45 });
  const promptKind=tb.getAttribute('data-roam-prompt');
  const greetingChar=tb.getAttribute('data-greeting-char');
  if(promptKind==='greeting' && greetingChar) markRoamGreetingDismissed(greetingChar);
  const afterPrompt=roamPromptDone;
  roamPromptDone=null;
  resetDialogAdvanceState();
  setDialogHidden(true);
  tb.classList.remove('season-flavor');
  tb.removeAttribute('data-roam-prompt');
  tb.removeAttribute('data-greeting-char');
  $('text').innerHTML='';
  setSpeaker(null);
  document.querySelectorAll('#portraits .p-slot').forEach(el=>{
    if(el.classList.contains('hidden')) return;
    el.classList.add('active'); el.classList.remove('dim');
  });
  save();

  // 季度提示关闭后直接从存档队列启动剧情；不再依赖临时回调变量。
  if(promptKind==='season'){
    if(resumePendingStories()) return true;
    if(checkStoryGates()) return true;
    if(typeof afterPrompt==='function') afterPrompt();
    return true;
  }
  if(typeof afterPrompt==='function') afterPrompt();
  return true;
}

function stagePointHitsOpaquePortrait(clientX, clientY){
  if(typeof clientX !== 'number' || typeof clientY !== 'number') return false;
  const slots = document.querySelectorAll('#portraits .p-slot:not(.hidden):not(.ps-leave)');
  for(const slot of slots){
    const img = slot.querySelector('img');
    if(!img) continue;
    const rect = img.getBoundingClientRect();
    if(!rect || !rect.width || !rect.height) continue;
    if(clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) continue;
    if(portraitPixelIsOpaque(img, clientX, clientY)) return true;
  }
  const cssPs = document.querySelectorAll('#portraits > .p-slot:not(.hidden,.ps-leave) > .stage-css-portrait');
  for(const cp of cssPs){
    const rect = cp.getBoundingClientRect();
    if(rect && rect.width && rect.height && clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom){
      return true;
    }
  }
  return false;
}

function bindAdvance(){
  const tb=$('text-box');
  if(!tb) return;
  tb.addEventListener('click', e=>{
    if(!dismissRoamPrompt()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  tb.onclick=e=>{
    if(e?.target?.closest?.('button')) return;
    advanceDialog();
  };
  const gameScreenEl=$('game-screen') || $('stage');
  if(gameScreenEl && !gameScreenEl._roamGreetingDismissBound){
    gameScreenEl._roamGreetingDismissBound = true;
    gameScreenEl.addEventListener('click', e=>{
      const tgt = e && e.target;
      if(document.body && document.body.classList.contains('ui-hidden')){
        if(tgt && tgt.closest && tgt.closest('#btn-ui, .overlay, .modal, #ai-drawer, #sys-popup, #card, #cg-screen')) return;
        if(isBlockingOverlayForShortcut()) return;
        uiShow();
        if(e && typeof e.stopPropagation === 'function') e.stopPropagation();
        return;
      }
      if(!S.freeRoam || typing || awaitingChoice) return;
      const curTb=$('text-box');
      if(!curTb || curTb.getAttribute('data-roam-prompt') !== 'greeting') return;
      if(tgt && tgt.closest && tgt.closest('#text-box, #choices, #action-bar, #sylvia-hub, #raising-hub, #loc-bar, #hotspots, .hotspot, .css-p, .overlay, .modal, #ai-drawer, #hud .hud-left, #hud .hud-right, #hud button, #hud a, #hud input, #hud .chip')) return;
      if(tgt && tgt.closest && tgt.closest('.p-slot')){
        const slot = tgt.closest('.p-slot');
        const img = slot && slot.querySelector('img');
        if(e.detail === 0 || (img && portraitPixelIsOpaque(img, e.clientX, e.clientY))) return;
        if(typeof document.elementFromPoint === 'function'){
          const pSlots = Array.from(document.querySelectorAll('#portraits .p-slot'));
          const prev = pSlots.map(el=>el.style.pointerEvents);
          pSlots.forEach(el=>{ el.style.pointerEvents = 'none'; });
          let under = null;
          try { under = document.elementFromPoint(e.clientX, e.clientY); }
          finally { pSlots.forEach((el, idx)=>{ el.style.pointerEvents = prev[idx]; }); }
          if(under && under.closest && under.closest('#text-box, #choices, #action-bar, #sylvia-hub, #raising-hub, #loc-bar, #hotspots, .hotspot, .css-p, #hud .hud-left, #hud .hud-right, #hud button, #hud .chip')) return;
        }
      }
      if(e && e.detail !== 0 && stagePointHitsOpaquePortrait(e.clientX, e.clientY)) return;
      dismissRoamPrompt();
    });
  }
}
bindAdvance();

// ========== CARD ==========
function spawnCardExitVeil(){
  if(typeof document === 'undefined' || !document.body) return;
  if(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')) return;
  try {
    if(typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  } catch(e){}
  if(typeof window !== 'undefined' && window.TitleDirector && typeof window.TitleDirector.playCardExitVeil === 'function'){
    try { window.TitleDirector.playCardExitVeil(); return; } catch(e){}
  }
  const veil = document.createElement('div');
  veil.className = 'card-exit-veil';
  veil.style.pointerEvents = 'none';
  veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);
  let removed = false;
  const cleanup = ()=>{ if(!removed){ removed = true; if(veil.parentNode) veil.parentNode.removeChild(veil); } };
  veil.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 450);
}
function stagePauseSpec(line, changedPov=false, povId, following){
  const cue = line.stage || line;
  const cut = cue.povCut ?? line.povCut;
  const wait = cue.beatPause ?? line.beatPause ?? line.wait;
  const hasWait = Number.isFinite(wait) && wait > 0;
  const nextCard = hasWait && !following?.if ? following?.card : null;
  const card = line.card || nextCard;
  if(!cut && !hasWait && !card && !changedPov) return null;
  const chapter = !!card && !cut;
  const isPov = !!cut || changedPov;
  const perspective = CHARS[povId]?.short;
  const holdMs = cut?.holdMs ?? (hasWait ? wait : null);
  return {
    chapter,
    vol:card?.vol,
    label:cut?.label ?? card?.t ?? card?.title ?? (isPov && perspective ? perspective + '视角' : ''),
    sub:cut?.sub ?? card?.s,
    tone:cut?.tone === 'dark' || (!isPov && !card) ? 'dark' : 'snow',
    holdMs:isPov && !chapter ? clamp(Number(holdMs) || 900, 750, 1100) : holdMs,
    clear:!!(cut || changedPov || card)
  };
}
function cancelStagePause(){
  if(!stagePause) return;
  const { card, timer, motion } = stagePause;
  stagePause = null;
  clearTimeout(timer);
  motion?.cancel();
  card.onclick = null;
  card.classList.remove('stage-pause');
  delete card.dataset.tone;
  delete card.dataset.phase;
  document.body.classList.remove('stage-pause-covered');
  show(card, 0);
}
function beginStagePause(spec, ready, outgoing=true){
  cancelStagePause();
  const card = $('card');
  const pause = stagePause = { card, chapter:spec.chapter, phase:'cover', timer:null, motion:null };
  card.classList.toggle('stage-pause', !spec.chapter);
  card.dataset.tone = spec.tone;
  card.dataset.phase = 'cover';
  $('card-vol').textContent = spec.vol || '';
  $('card-t').textContent = spec.label || '';
  $('card-s').textContent = spec.sub || '';
  card.querySelector('.card-tip').hidden = !spec.label;
  show(card, 1);
  if(spec.chapter) sfx('page');
  const advance = ()=>{
    if(stagePause !== pause || pause.phase !== 'hold') return;
    clearTimeout(pause.timer);
    const voice = window.VoiceEngine;
    if(!window.VNUx?.isSkipMode?.() && voice?.isPlaying?.() && voice.shouldInterruptOnAdvance?.() === false && voice.onEndedOnce){
      if(!pause.waitingForVoice){
        pause.waitingForVoice = true;
        voice.onEndedOnce(()=>{
          pause.waitingForVoice = false;
          advance();
        });
      }
      return;
    }
    card.dataset.phase = pause.phase = 'covered';
    if(spec.chapter){
      sfx('glass_tap', { gain:0.58 });
      show(card, 0);
      spawnCardExitVeil();
    }
    ready();
  };
  const hold = ()=>{
    if(stagePause !== pause) return;
    card.dataset.phase = pause.phase = 'hold';
    document.body.classList.add('stage-pause-covered');
    if(spec.clear){
      const previous = stageState;
      commitStage(reduceStage(previous, { cut:true, cgKey:null, mode:'ensemble' }), true);
      stageVisualState(previous, stageState, true);
    }
    card.onclick = advance;
    if(spec.holdMs !== null) pause.timer = setTimeout(advance, spec.holdMs);
  };
  if(!spec.chapter && outgoing && typeof card.animate === 'function'){
    pause.motion = card.animate([{ opacity:0 }, { opacity:1 }], {
      duration:450, easing:'cubic-bezier(.4,0,.2,1)'
    });
    pause.motion.onfinish = hold;
  } else hold();
}
function revealStagePause(done){
  const pause = stagePause;
  if(!pause) { done(); return; }
  pause.card.dataset.phase = pause.phase = 'reveal';
  const finish = ()=>{
    if(stagePause !== pause) return;
    cancelStagePause();
    done();
  };
  if(!pause.chapter && typeof pause.card.animate === 'function' && !stageInstant()){
    pause.motion = pause.card.animate([{ opacity:1 }, { opacity:0 }], {
      duration:420, easing:'cubic-bezier(.22,1,.36,1)'
    });
    pause.motion.onfinish = finish;
  } else finish();
}


// ========== CG 演出（情绪爆点：全屏图 + 彩色台词 + 点击推进） ==========
// 说话人 → CSS 配色类
const CG_CHAR_CLASS = {
  sylvia:'c-sylvia', claude:'c-claude', sophia:'c-sophia', reno:'c-reno',
  beatrice:'c-beatrice', alice:'c-alice',
};
function cgCharClass(ch){
  if(!ch) return 'c-narrator';
  if(ch==='sylvia'||ch==='希尔维亚'||ch==='希尔维亚·维斯特利亚') return 'c-sylvia';
  if(ch==='claude'||ch==='克劳德') return 'c-claude';
  if(ch==='sophia'||ch==='索菲亚') return 'c-sophia';
  if(ch==='reno'||ch==='雷纳德') return 'c-reno';
  if(ch==='beatrice'||ch==='贝阿特丽丝'||ch==='贝蒂') return 'c-beatrice';
  if(ch==='alice'||ch==='爱丽丝') return 'c-alice';
  return 'c-narrator';
}
const CG_FALLBACK_BG = {};
let cgImage = null;   // 当前 CG 图（避免连续同图时重复设 background 导致闪烁）
let _cgHideTimer = null;
let cgPaintRevision = 0;
function cgShow(name, options={}){
  if(!options.stageApplied && stageState.cgKey !== name){
    commitStage(reduceStage(stageState, { cgKey:name, mode:'cg' }), true);
  }
  // 隐藏全部 UI，显示全屏 CG
  cgActive = true;
  if(_cgHideTimer){ clearTimeout(_cgHideTimer); _cgHideTimer = null; }
  if(name){
    if(!S.unlockedCGs) S.unlockedCGs = {};
    S.unlockedCGs[name] = true;
    if(!codex.cgs) codex.cgs = {};
    if(!codex.cgs[name]){ codex.cgs[name] = true; saveCodex(); }
    if(typeof VNUx !== 'undefined' && VNUx.markCgUnlocked){
      try { VNUx.markCgUnlocked(name); } catch(e){}
    }
  }
  const backdrop = $('cg-bg');
  const cs=$('cg-screen');
  const instant = options.instant || stageInstant();
  if(cs){
    cs.style.pointerEvents = '';
    cs.style.transitionDuration = instant ? '0ms' : '240ms';
    if(cs.classList.contains('hidden')){
      cs.classList.add('faded');
      show(cs, 1);
    }
  }
  if(name !== cgImage){
    cgImage = name;
    const targetUrl = CG_FALLBACK_BG[name] || `assets/cg/${name}`;
    const revision = ++cgPaintRevision;
    decodeStageImage(targetUrl).then(ok=>{
      if(revision !== cgPaintRevision || !cgActive) return;
      const oldImage = backdrop.style.backgroundImage;
      const newImage = ok ? `url("${targetUrl}")` : '';
      backdrop.querySelector('.cg-outgoing')?.remove();
      if(oldImage && newImage && oldImage !== newImage && !instant && !stageInstant() && !cs.classList.contains('faded')){
        const outgoing = document.createElement('div');
        outgoing.className = 'cg-outgoing';
        Object.assign(outgoing.style, {
          position:'absolute', inset:'0', pointerEvents:'none',
          backgroundImage:oldImage, backgroundSize:'cover', backgroundPosition:'center'
        });
        backdrop.appendChild(outgoing);
        outgoing.animate([{ opacity:1 }, { opacity:0 }], { duration:240 }).onfinish = ()=>outgoing.remove();
      }
      backdrop.style.backgroundImage = newImage;
      backdrop.classList.toggle('noimg', !ok);
      cs.classList.remove('faded');
    });
  }
  if(!document.body.classList.contains('cg-mode')) document.body.classList.add('cg-mode');
}
let cgTyping = false;      // CG 台词是否正在逐字打出
let cgSpeakerHtml = '';    // 当前 CG 说话人 HTML（打字补全用）
let cgLineHtml = '';       // 当前 CG 完整台词 HTML
function cgBuildHtml(speaker, text, isNarrator){
  const cls = cgCharClass(isNarrator ? null : speaker);
  return {
    spk: (speaker && !isNarrator ? `<div class="cg-speaker ${cls}">${escapeText(speaker)}</div>` : ''),
    line: `<div class="cg-line ${cls}">${escapeText(text)}</div>`,
  };
}
// CG 台词逐字快速打出（与一般对话打字机速度一致）
function cgTextType(speaker, text, isNarrator, done){
  const box = $('cg-text');
  const { spk, line } = cgBuildHtml(speaker, text, isNarrator);
  cgSpeakerHtml = spk; cgLineHtml = line;
  const full = text || '';
  if(!full || currentTypeSpeed === 'instant'){ box.innerHTML = spk + line; if(done) done(); return; }
  cgTyping = true;
  let idx = 0;
  const sp = typeSpeedParams();
  box.innerHTML = spk + `<div class="cg-line ${cgCharClass(isNarrator?null:speaker)}"></div>`;
  const timer = setInterval(()=>{
    if(!cgTyping){ clearInterval(timer); return; }
    idx = Math.min(full.length, idx + sp.step);
    box.innerHTML = spk + `<div class="cg-line ${cgCharClass(isNarrator?null:speaker)}">${escapeText(full.slice(0,idx))}</div>`;
    if(idx >= full.length){
      clearInterval(timer); cgTyping = false;
      box.innerHTML = spk + line;
      if(done) done();
    }
  }, sp.ms);
}
function cgText(speaker, text, isNarrator){
  // 立即显示完整（用于测试/兜底）
  const box = $('cg-text');
  const { spk, line } = cgBuildHtml(speaker, text, isNarrator);
  box.innerHTML = spk + line;
}
let cgActive = false;
function cgHide(immediate, stageApplied=false){
  if(!stageApplied && stageState.cgKey){
    commitStage(reduceStage(stageState, { cgKey:null, mode:'ensemble' }), true);
  }
  immediate = immediate || stageInstant();
  cgPaintRevision++;
  cgActive = false;
  cgImage = null;
  cgTyping = false;
  if(_cgHideTimer){ clearTimeout(_cgHideTimer); _cgHideTimer = null; }
  const cs=$('cg-screen');
  if(cs){
    cs.onclick = null;
    cs.style.pointerEvents = 'none';
    if(immediate){
      show(cs, 0);
      cs.classList.remove('faded');
      cs.style.pointerEvents = '';
    } else if(!cs.classList.contains('hidden')){
      cs.style.transitionDuration = '240ms';
      cs.classList.add('faded');           // 淡出再隐藏
      _cgHideTimer = setTimeout(()=>{
        _cgHideTimer = null;
        if(!cgActive){
          show(cs, 0); cs.classList.remove('faded'); cs.style.pointerEvents = '';
          $('cg-bg').querySelector('.cg-outgoing')?.remove();
          $('cg-bg').style.backgroundImage = '';
          $('cg-text').innerHTML = '';
        }
      }, 240);
    }
  }
  document.body.classList.remove('cg-mode');
  if(!_cgHideTimer){
    $('cg-bg')?.querySelector('.cg-outgoing')?.remove();
    if($('cg-bg')) $('cg-bg').style.backgroundImage = '';
    if($('cg-text')) $('cg-text').innerHTML = '';
  }
}

// ========== FREE ROAM ==========


function phaseAreaAllowed(area){
  const ph = S.phase;
  if(ph==='prologue' || ph==='childhood' || ph==='youth'){
    return area==='公爵府' || area==='领地' || area==='王都';
  }
  if(ph==='academy'){
    // 入学后不可自由回公爵府与领地（利维莫尔镇/海滨别墅等）
    return area==='魔法大学' || area==='王都';
  }
  if(ph==='journey' || ph==='finale'){
    // 旅途后不可自由回学院/公爵府
    return area==='旅途' || area==='澄岚镇' || area==='赫兰' || area==='王都';
  }
  return true;
}
function locAllowed(id){
  const L = LOCS[id];
  if(!L || !L.unlock) return false;
  return phaseAreaAllowed(L.area);
}

function canUseExit(ex){
  if(ex.needAge!=null && S.ageY < ex.needAge) return false;
  if(ex.needFlag && !flag(ex.needFlag)) return false;
  if(ex.needPhase && S.phase !== ex.needPhase) return false;
  // 未满1岁：不能自由走动（除非特殊 fuss 事件）
  if(S.ageY < 1 && !ex.babyFuss && !ex.allowInfant) return false;
  const L = LOCS[ex.to];
  if(!L) return false;
  if(!phaseAreaAllowed(L.area)) return false;
  if(!L.unlock){
    if(ex.needAge!=null && S.ageY >= ex.needAge) L.unlock = true;
    else if(ex.needAge==null && S.ageY >= 1) L.unlock = true;
  }
  return !!L.unlock && phaseAreaAllowed(L.area);
}

function doBabyFuss(toId, stCost){
  if(stCost>0 && !spendST(stCost, { deferExhaustion: true })) return;
  const dest = LOCS[toId]?.name || toId;
  // 短暂被抱出去，再抱回育婴室
  const carrier = Math.random()<0.5 ? 'sophia' : 'beatrice';
  const cname = CHARS[carrier]?.short || '家人';
  playStaminaActionLines([
    {ch:carrier, speaker:cname, text: carrier==='beatrice' ? '欸——妹妹想出去？那、那姐姐抱你去看看！不能太久哦！' : '想看看外面吗？好，妈妈抱你出去一会儿。'},
    {text:`被${cname}抱出了育婴室。视野晃动，走廊的画像与窗外的光一晃而过。`, loc:toId, bg: LOCS[toId]?.bg},
    {ch:carrier, speaker:cname, text: carrier==='beatrice' ? '好了好了！看完了！姐姐胳膊酸了——回床上！' : '风有点凉。我们回去吧，小希尔维亚。'},
    {text:'又被稳稳抱回育婴室。纱帐、熟悉的天花板。外面的世界，只好等自己会走路。', loc:'nursery', bg:LOCS.nursery?.bg}
  ]);
}
const portraitAlphaCache = new WeakMap();
function portraitPixelIsOpaque(img, clientX, clientY){
  if(!img || !img.complete || !img.naturalWidth || !img.naturalHeight) return true;
  const rect=img.getBoundingClientRect();
  if(!rect.width || !rect.height) return true;
  const isCoarse = !!(typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches);
  const pad = isCoarse ? 10 : 0;
  if(clientX<rect.left-pad || clientX>rect.right+pad || clientY<rect.top-pad || clientY>rect.bottom+pad) return false;
  try{
    const src=img.currentSrc || img.src || '';
    let hit=portraitAlphaCache.get(img);
    if(!hit || hit.src!==src || hit.nw!==img.naturalWidth || hit.nh!==img.naturalHeight){
      const scale=Math.min(1,512/Math.max(img.naturalWidth,img.naturalHeight));
      const w=Math.max(1,Math.round(img.naturalWidth*scale));
      const h=Math.max(1,Math.round(img.naturalHeight*scale));
      const canvas=document.createElement('canvas');
      canvas.width=w; canvas.height=h;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx) return true;
      ctx.drawImage(img,0,0,w,h);
      hit={src,nw:img.naturalWidth,nh:img.naturalHeight,w,h,ctx};
      portraitAlphaCache.set(img,hit);
    }
    const pts = isCoarse
      ? [[clientX,clientY],[clientX-10,clientY],[clientX+10,clientY],[clientX,clientY-10],[clientX,clientY+10]]
      : [[clientX,clientY]];
    for(const [px, py] of pts){
      if(px<rect.left || px>rect.right || py<rect.top || py>rect.bottom) continue;
      const x=clamp(Math.floor((px-rect.left)/rect.width*hit.w),0,hit.w-1);
      const y=clamp(Math.floor((py-rect.top)/rect.height*hit.h),0,hit.h-1);
      if(hit.ctx.getImageData(x,y,1,1).data[3]>=24) return true;
    }
    return false;
  }catch(e){
    // 同源图片正常可读；若浏览器阻止 canvas 读取，则保守地仍把它视为角色本体。
    return true;
  }
}
function forwardPortraitClick(clientX,clientY){
  if(typeof document.elementFromPoint!=='function') return false;
  const slots=Array.from(document.querySelectorAll('#portraits .p-slot'));
  const previous=slots.map(el=>el.style.pointerEvents);
  slots.forEach(el=>{ el.style.pointerEvents='none'; });
  let under=null;
  try{ under=document.elementFromPoint(clientX,clientY); }
  finally{ slots.forEach((el,i)=>{ el.style.pointerEvents=previous[i]; }); }
  const hotspot=under && under.closest ? under.closest('.hotspot') : null;
  if(!hotspot) return false;
  hotspot.click();
  return true;
}

function formatStCostRange(costs){
  if(!costs || !costs.length) return '';
  const lo = Math.min.apply(null, costs);
  const hi = Math.max.apply(null, costs);
  return lo === hi ? `体${lo}` : `体${lo}–${hi}`;
}

function syncActionBarAvailability(){
  if(typeof document === 'undefined') return;
  const bar = $('action-bar');
  if(!bar) return;
  const trainList = (typeof trainActionsHere === 'function') ? trainActionsHere(['magic','body']) : [];
  const studyList = (typeof trainActionsHere === 'function') ? trainActionsHere(['mind']) : [];
  const courseList = (typeof availableCourses === 'function') ? availableCourses() : [];
  const canTrain = trainList.length > 0;
  const canStudy = studyList.length > 0;
  const canCourse = courseList.length > 0;
  const raisingLocked = (S.ageY || 0) < 1;
  const raisingHub = window.RaisingHub;
  const sheetUnavailable = !raisingLocked && raisingHub?.hasRaisingActions &&
    !canTrain && !canStudy && !canCourse && !raisingHub.hasRaisingActions(S);
  const rested = (S.restThisSeason || 0) >= 1;
  const trainCosts = trainList.map(a => trainTierSt(a.tier));
  const studyCosts = studyList.map(a => trainTierSt(a.tier));
  const courseCosts = courseList.map(c => trainTierSt(courseTier(c)));
  const trainRange = formatStCostRange(trainCosts);
  const studyRange = formatStCostRange(studyCosts);
  const courseRange = formatStCostRange(courseCosts);
  const quietBonusSt = hasSkill('quiet_mind') ? 1 : 0;
  const hasLullaby = hasSkill('lullaby');
  const restStGain = Math.floor((S.mst || 5) / 3) + quietBonusSt;
  const restLeisureGain = hasLullaby ? 10 : 4;

  const setBtnCost = (btn, txt, hideBolt)=>{
    if(!btn) return;
    const costEl = btn.querySelector('.ab-cost');
    if(!costEl) return;
    const bolt = costEl.querySelector('.ab-bolt');
    const sp = costEl.querySelector('span');
    if(bolt) bolt.style.display = hideBolt ? 'none' : '';
    if(sp) sp.textContent = txt;
    else costEl.textContent = txt;
  };

  const rules = [
    [
      'train',
      canTrain,
      canTrain
        ? `当前地点可进行 ${trainList.length} 项修行（${trainRange}），点击展开研习手札`
        : '此处暂不适合修行',
      canTrain ? trainRange : '—',
      !canTrain
    ],
    [
      'study',
      canStudy,
      canStudy
        ? `当前地点可进行 ${studyList.length} 项研读（${studyRange}），点击展开研习手札`
        : '此处无书可读',
      canStudy ? studyRange : '—',
      !canStudy
    ],
    [
      'course',
      canCourse,
      canCourse
        ? `当前可修习 ${courseList.length} 门课程（${courseRange} · 名师指导收益 +20%，进阶可领悟技能）`
        : '当前阶段暂无可修习的课程，随年龄与历程推进解锁',
      canCourse ? courseRange : '—',
      !canCourse
    ],
    [
      'rest',
      !rested && S.st > 0,
      S.st <= 0 ? '本季体力已耗尽，请推进下个季度' : rested
        ? '本季度已经休息过一次，推进至下个季度可再次休整'
        : `本季限 1 次 · 回满生命、回复 50% 魔力、体力 +${restStGain}、悠闲 +${restLeisureGain}`,
      rested ? '已休' : '恢复',
      true
    ]
  ];
  rules.forEach(([act, ok, tip, costTxt, hideBolt])=>{
    const btn = bar.querySelector(`[data-act="${act}"]`);
    if(!btn) return;
    if(act !== 'rest'){
      btn.disabled = !!sheetUnavailable;
      if(raisingLocked){
        btn.classList.remove('is-unavailable');
        btn.removeAttribute('aria-disabled');
        btn.removeAttribute('data-indie-tip');
        btn.removeAttribute('title');
        return;
      }
      if(sheetUnavailable) tip = '此处暂无可安排的研习活动。';
    }
    btn.classList.toggle('is-unavailable', !ok);
    btn.setAttribute('aria-disabled', ok ? 'false' : 'true');
    if(btn.hasAttribute('title')) btn.removeAttribute('title');
    if(tip && btn.getAttribute('data-indie-tip') !== tip) btn.setAttribute('data-indie-tip', tip);
    setBtnCost(btn, costTxt, hideBolt);
  });
}

function renderHotspots({preserveRoamStage=false}={}){
  const box = $('hotspots');
  if(!box) return;
  box.innerHTML = '';
  try{ while(box.firstChild) box.removeChild(box.firstChild); }catch(e){}
  if(!S.freeRoam){
    show(box,0);
    if(!roamDialogActive) $('portraits')?.classList.remove('roam-npc');
    if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.syncSylviaHub === 'function'){
      try { window.RaisingHub.syncSylviaHub(); } catch(e){}
    }
    return;
  }
  syncActionBarAvailability();
  let list = (EXITS[S.loc] || []).slice();
  if(S.ageY < 1 && S.loc === 'nursery'){
    list.push(
      {babyFuss:true, fussTo:'parlor', label:'闹着要出去', icon:'baby', x:50, y:40, st:1},
      {babyFuss:true, fussTo:'hallway', label:'要看走廊', icon:'door', x:82, y:52, st:1}
    );
  } else {
    // 非婴儿育婴室：绝不保留 fuss 出口
    list = list.filter(ex => !ex.babyFuss);
  }
  const usable = list.filter(ex => {
    if(ex.babyFuss) return S.ageY < 1 && S.loc === 'nursery';
    return canUseExit(ex);
  });
  if(S.loc === 'northforest'){
    usable.push({combatStage:'north_forest_hunt', label:'实战讨伐·群狼与影豺', icon:'sword', x:50, y:36});
  } else if(S.loc === 'training_field' && flag('met_aino') && !flag('ch_ice_melt_1')){
    usable.push({combatStage:'aino_sparring', label:'冰上实战·三击切磋', icon:'ice_cube', x:86, y:36});
  } else if(S.loc === 'ice_canyon' && flag('ch_distant_wind_1')){
    usable.push({combatStage:'hulan_beast_tide', label:'北境协防·冰封峡谷', icon:'mountain', x:86, y:30});
  }
  const optEvents = getAvailableOptionalEvents(S.loc);
  optEvents.slice(0, 3).forEach((ev, idx)=>{
    usable.push({
      optionalEvent: ev,
      egg: true,
      label: ev.label || ev.title || '剧情事件',
      icon: ev.icon || 'spark',
      x: clamp(14 + idx * 18, 12, 86),
      y: 26 + (idx % 2) * 14
    });
  });
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.getShopVenueAtLoc === 'function'){
    try {
      const venue = window.RaisingHub.getShopVenueAtLoc(S.loc, S);
      if(venue){
        const pos = venue.hotspotPos || { x: 80, y: 58 };
        usable.push({
          shopVenue: venue,
          label: venue.hotspotLabel || venue.name || '集市商摊',
          icon: 'market',
          x: pos.x,
          y: pos.y
        });
      }
    } catch(e){ console.error('RaisingHub.getShopVenueAtLoc', e); }
  }
  const peeps = whoIsHere();
  const targetPeeps = peeps.slice(0, 4);
  const pRoot = $('portraits');
  const fromStory = stageSurface !== 'roam';
  if(pRoot){
    pRoot.classList.add('roam-npc');
    pRoot.dataset.stageSurface = 'roam';
  }
  if(fromStory || stageState.loc !== S.loc){
    if(preserveRoamStage){
      if(pRoot) pRoot.dataset.camera = 'full';
      if($('bg')) $('bg').dataset.camera = 'full';
    } else {
      clearPortraits();
    }
    stageState = { ...createStageState({ sceneInstance:'roam:' + ++stageInstance, loc:S.loc, bgKey:S.bg }), surface:'roam' };
  }
  stageSurface = 'roam';
  const bindRoamPortraitClick = (el, id)=>{
    if(!el) return;
    el.style.pointerEvents = 'auto';
    el.style.cursor = 'pointer';
    el.onclick = (e)=>{
      if(!S.freeRoam){ e.stopPropagation(); return; }
      const img=el.querySelector('img');
      // detail===0 表示键盘/脚本触发；真实指针点击才进行透明像素命中检测。
      const onCharacter=e.detail===0 || portraitPixelIsOpaque(img,e.clientX,e.clientY);
      if(!onCharacter){
        if(forwardPortraitClick(e.clientX,e.clientY)){
          e.stopPropagation();
        }
        return;
      }
      e.stopPropagation();
      sfx('click');
      talkTo(id);
    };
  };
  renderRoamPortraits(targetPeeps, bindRoamPortraitClick);
  if(!usable.length && !peeps.length){
    show(box,0);
    if(typeof BranchingDirector !== 'undefined' && BranchingDirector.renderVignetteHotspots) BranchingDirector.renderVignetteHotspots();
    if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.syncSylviaHub === 'function'){
      try { window.RaisingHub.syncSylviaHub(); } catch(e){}
    }
    return;
  }
  show(box,1);
  // 计算当前在场立绘的水平中心（与 layoutPortraits 一致），按视口宽度自适应热点避让（含 960px 多人立绘防遮挡）
  const pCount = Math.min(4, peeps.length);
  const portraitXs = pCount === 1 ? [50] : pCount === 2 ? [30, 70] : pCount === 3 ? [20, 50, 80] : pCount >= 4 ? [14, 38, 62, 86] : [];
  const vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1440;
  const halfW = vw < 1100 ? 18 : (vw < 1360 ? 16 : 14);
  const placed = [];
  const fullHeightPortraits = window.matchMedia?.('(min-width: 1121px) and (min-height: 640px) and (orientation: landscape)')?.matches;
  const hitsPortrait = (x, y) => (fullHeightPortraits || y >= 19) && portraitXs.some(px => Math.abs(x - px) < halfW);
  const hitsLocBar = (x, y) => y < 15 && x < 44;
  const hitsPlaced = (x, y) => placed.some(p => Math.abs(p.x - x) < 13 && Math.abs(p.y - y) < 8);
  usable.forEach((ex,i)=>{
    const origX = clamp(ex.x || (16 + i * 18), 9, 91);
    const origY = clamp(ex.y || 48, 14, 62);
    let hx = origX;
    let hy = origY;
    if(hitsPortrait(hx, hy) || hitsLocBar(hx, hy) || hitsPlaced(hx, hy)){
      const cands = [];
      const flankXs = origX <= 50 ? [9, 91, 12, 88] : [91, 9, 88, 12];
      const flankYs = [hy, 30, 44, 56, 22];
      for(const fx of flankXs){
        for(const fy of flankYs){
          cands.push([fx, clamp(fy, 20, 60)]);
        }
      }
      if(pCount === 2 && vw >= 1150){
        [hy, 26, 40, 54].forEach(cy => cands.push([50, clamp(cy, 20, 60)]));
      }
      const upperHigh = [52, 70, 86, 61, 78].sort((a,b) => Math.abs(a - origX) - Math.abs(b - origX));
      upperHigh.forEach(ux => cands.push([ux, 14]));
      const upperMid = [14, 86, 32, 68, 50, 22, 78].sort((a,b) => Math.abs(a - origX) - Math.abs(b - origX));
      upperMid.forEach(ux => cands.push([ux, 17]));
      let chosen = null;
      for(const [cx, cy] of cands){
        if(!hitsPortrait(cx, cy) && !hitsLocBar(cx, cy) && !hitsPlaced(cx, cy)){
          chosen = [cx, cy];
          break;
        }
      }
      if(!chosen){
        // 4 人全满极窄场景兜底：在上空清朗区挑与已放热点间距最大者
        let bestScore = -1e9;
        const skyPool = [[52,14],[70,14],[86,14],[14,17],[32,17],[68,17],[86,17],[50,17],[22,17],[78,17]];
        for(const [cx, cy] of skyPool){
          if(hitsLocBar(cx, cy)) continue;
          const minP = placed.length ? Math.min(...placed.map(p => Math.hypot(p.x - cx, (p.y - cy) * 1.6))) : 99;
          const score = minP - Math.abs(cx - origX) * 0.05;
          if(score > bestScore){ bestScore = score; chosen = [cx, cy]; }
        }
      }
      if(chosen){ hx = chosen[0]; hy = chosen[1]; }
    }
    if(vw <= 520){
      hx = clamp(hx, 22, 78);
    }
    placed.push({ x: hx, y: hy });
    const b = document.createElement('button');
    b.className = 'hotspot' + (ex.egg?' egg':'') + (ex.babyFuss?' locked-baby':'') + (ex.shopVenue?' shop-spot':'');
    b.style.left = hx + '%';
    b.style.top = hy + '%';
    b.innerHTML = `<span class="hs-icon">${uiIco(ex.icon || LOCS[ex.to]?.icon || 'door', 14)}</span>${ex.label||LOCS[ex.to]?.name||ex.to}`;
    b.onclick = (e)=>{
      e.stopPropagation();
      if(!S.freeRoam) return;
      sfx('click');
      if(ex.shopVenue){
        if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.openShopModal === 'function'){
          window.RaisingHub.openShopModal('market');
        }
        return;
      }
      if(ex.optionalEvent){
        if(SCENES[ex.optionalEvent.id]) runScene(ex.optionalEvent.id);
        return;
      }
      if(ex.combatStage){ startBattle({stageId: ex.combatStage, fullRestore: true}, ()=>enterFreeRoam({ deferGreeting: true })); return; }
      if(ex.babyFuss){ doBabyFuss(ex.fussTo || 'parlor', ex.st || 0); return; }
      enterLoc(ex.to);
    };
    box.appendChild(b);
  });
  if(typeof BranchingDirector !== 'undefined' && BranchingDirector.renderVignetteHotspots) BranchingDirector.renderVignetteHotspots();
  layoutRoamSkyBandHotspots();
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.syncSylviaHub === 'function'){
    try { window.RaisingHub.syncSylviaHub(); } catch(e){}
  }
}

function layoutRoamSkyBandHotspots(){
  const box = $('hotspots');
  if(!box || !S || !S.freeRoam) return;
  const vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1440;
  const pCount = (typeof whoIsHere === 'function') ? Math.min(4, whoIsHere().length) : (Array.isArray(stage) ? Math.min(4, stage.length) : 0);
  const spots = Array.from(box.querySelectorAll('.hotspot'));
  if(!spots.length) return;
  if(vw > 1040 || pCount < 1){
    spots.forEach(el => {
      el.classList.remove('sky-band');
      el.style.maxWidth = '';
    });
    return;
  }
  const boxRect = box.getBoundingClientRect ? box.getBoundingClientRect() : null;
  const boxW = boxRect && boxRect.width ? boxRect.width : 0;
  let skySpots;
  if(pCount >= 2){
    skySpots = spots.slice();
  } else {
    // 1 人房间在窄视口下，仅将实测会与立绘槽位或地点条交叠的热点（如居中出口/偏左轶事）抬入顶部清朗天空带
    const pRoot = $('portraits');
    const pRects = [];
    if(pRoot && pRoot.querySelectorAll){
      pRoot.querySelectorAll('.p-slot:not(.hidden)').forEach(sl => {
        const r = sl.getBoundingClientRect ? sl.getBoundingClientRect() : null;
        if(r && r.width > 0 && r.height > 0) pRects.push(r);
      });
    }
    const locBar0 = $('loc-bar');
    const locRect0 = (locBar0 && locBar0.getBoundingClientRect) ? locBar0.getBoundingClientRect() : null;
    skySpots = [];
    spots.forEach(el => {
      el.classList.remove('sky-band');
      el.style.maxWidth = '';
      if(boxW <= 0 || !pRects.length){
        const lx = parseFloat(el.style.left);
        if(!isNaN(lx) && Math.abs(lx - 50) < 22) skySpots.push(el);
        return;
      }
      const r = el.getBoundingClientRect();
      const hitP = pRects.some(pr => r.right > pr.left - 4 && r.left < pr.right + 4 && r.bottom > pr.top - 4 && r.top < pr.bottom + 4);
      const hitL = !!(locRect0 && locRect0.width > 0 && r.right > locRect0.left - 6 && r.left < locRect0.right + 6 && r.bottom > locRect0.top - 4 && r.top < locRect0.bottom + 4);
      if(hitP || hitL) skySpots.push(el);
    });
    if(!skySpots.length) return;
  }
  skySpots.sort((a, b) => {
    const rank = el => el.classList.contains('vignette-spot') ? 2 : (el.classList.contains('shop-spot') ? 1 : 0);
    return rank(a) - rank(b);
  });
  skySpots.forEach(el => {
    el.classList.add('sky-band');
    el.style.maxWidth = '';
  });
  if(boxW > 0){
    const locBar = $('loc-bar');
    const locRect = (locBar && locBar.getBoundingClientRect) ? locBar.getBoundingClientRect() : null;
    const locRightRel = (locRect && locRect.width > 0) ? Math.max(0, locRect.right - boxRect.left) : Math.round(boxW * 0.25);
    const startPx = Math.max(locRightRel + 12, Math.round(boxW * 0.22));
    const endPx = boxW - 4;
    const availW = Math.max(120, endPx - startPx);
    const n = skySpots.length;
    const minGap = 6;
    let widths = skySpots.map(el => Math.ceil(el.getBoundingClientRect().width || 80));
    let sumW = widths.reduce((a, b) => a + b, 0);
    if(sumW + minGap * (n - 1) > availW){
      const perCap = Math.max(52, Math.floor((availW - minGap * (n - 1)) / n));
      skySpots.forEach(el => { el.style.maxWidth = perCap + 'px'; });
      widths = skySpots.map(el => Math.ceil(el.getBoundingClientRect().width || perCap));
      sumW = widths.reduce((a, b) => a + b, 0);
    }
    const slack = Math.max(0, availW - sumW);
    const gap = n > 1 ? Math.min(16, Math.max(minGap, Math.floor(slack / (n + 1)))) : 0;
    const usedW = sumW + gap * (n - 1);
    let cursor = startPx + Math.max(0, Math.floor((availW - usedW) / 2));
    if(cursor + usedW > endPx) cursor = Math.max(startPx, endPx - usedW);
    skySpots.forEach((el, idx) => {
      const w = widths[idx];
      const cx = cursor + w / 2;
      const pct = clamp((cx / boxW) * 100, 12, 96);
      el.style.left = pct.toFixed(2) + '%';
      el.style.top = '19px';
      cursor += w + gap;
    });
  } else {
    const n = skySpots.length;
    skySpots.forEach((el, idx) => {
      const pct = n === 1 ? 64 : (32 + (idx * 58) / (n - 1));
      el.style.left = pct.toFixed(2) + '%';
      el.style.top = '19px';
    });
  }
}

function setPov(on){
  document.body.classList.toggle('pov-hidden', !!on);
  // 由 body.pov-hidden CSS 精确隐藏 .hud-left、玩法按钮与 #loc-bar，保留右上极简 4 键（档案/沉浸/音量/标题）
  const hud=$('hud'); if(hud){ hud.style.opacity = ''; hud.style.pointerEvents = ''; }
  const lb=$('loc-bar'); if(lb){ lb.style.opacity = on ? '0' : ''; lb.style.pointerEvents = on ? 'none' : ''; }
}
function enterFreeRoam(options={}){
  // 到达自由探索代表当前场景已经完整结束；此时才提交门控完成标记。
  if(currentScene) markStoryGateCompleted(currentScene);
  // 若剧情链还有后续场景，则直接衔接，不进入自由行动
  if(storyChain && storyChain.idx < storyChain.queue.length){ stepChain(); return; }
  if(storyChain && storyChain.idx >= storyChain.queue.length) storyChain=null;
  S.storyPending=[];
  stageLoadPending = false;
  delete S._stageSave;
  S._lineIdx=0;
  delete S._resumeLineIdx;
  delete S._resumeSceneId;
  currentScene=null;
  cancelStagePause();
  resetDialogAdvanceState();
  // 「视角」与瞬态覆盖层结束：恢复顶部 HUD，清理未退出 CG/报幕卡
  setPov(false);
  if(cgActive || isOverlayVisible('cg-screen')) cgHide(true);
  const cardEl=$('card');
  if(cardEl && !cardEl.classList.contains('hidden')){ cardEl.onclick=null; show(cardEl,0); }
  sceneBgmType = null;             // 场景结束，进入自由探索：允许按背景推断切回日常音乐
  bgmOverlayStack = [];
  if(options.restoreLoc) bgmLoc = null;
  roamPromptDone = null;
  const preserveRoamStage = roamDialogActive && stageState.loc === S.loc;
  roamDialogActive = false;
  document.body.classList.remove('roam-dialog');
  document.body.classList.add('roam');
  S.freeRoam=true;
  awaitingChoice=false; setAwaitingChoiceUI(false); show('action-bar',1); syncActionBarHeight(); updateHUD(); syncStageChromeMode(); updateLocBar(); syncActionBarAvailability(); save();
  if(options.restoreLoc){
    const targetBg = (LOCS[S.loc] && LOCS[S.loc].bg) || S.bg;
    if(targetBg) setBG(targetBg);
    bgmFreeRoam(targetBg || '', S.phase, S.loc);
  }
  const box=$('choices'); if(box) box.innerHTML='';
  setSpeaker(null);
  const nextBtn=document.querySelector('[data-act="next"]');
  if(nextBtn){
    const lbl=nextBtn.querySelector('.abtn-label');
    if(lbl) lbl.textContent = S.ageY < 1 ? '下一年' : '下个季度';
    else nextBtn.textContent = S.ageY < 1 ? '下一年' : '下个季度';
  }
  // 不再自动显示“点击出口移动”等地点教学对话框。
  const dialogBox=$('text-box');
  setDialogHidden(true);
  dialogBox.classList.remove('season-flavor');
  dialogBox.removeAttribute('data-roam-prompt');
  dialogBox.removeAttribute('data-greeting-char');
  $('text').innerHTML = '';
  renderHotspots({preserveRoamStage});
  // 由季度推进触发的剧情全部结束后，再补显示该季度的风物提示。
  if(showPendingSeasonFlavor()) return;
  const shouldDeferGreeting = !!(options.deferGreeting || (options.restoreLoc && options.allowGreeting !== true));
  if(!shouldDeferGreeting) maybeShowRoamGreeting();
}

const SEASON_FLAVOR = [
  '风物：新芽初醒。',
  '风物：蝉鸣入夏。',
  '风物：叶染浅金。',
  '风物：初雪落檐。'
];
function seasonFlavorText(season=S.season){
  const s=clamp(Number(season)||0,0,3);
  return dateStr()+'\n'+SEASON_FLAVOR[s];
}
function showSeasonFlavor(done){
  const tb=$('text-box');
  resetDialogAdvanceState();
  const text=seasonFlavorText();
  setSpeaker(null);
  setDialogRows(text);
  $('text').innerHTML=escapeText(text);
  setDialogHidden(false);
  tb.classList.add('season-flavor');
  tb.setAttribute('data-roam-prompt','season');
  tb.removeAttribute('data-greeting-char');
  roamPromptDone = typeof done==='function' ? done : null;
  save();
  return text;
}
function showPendingSeasonFlavor(){
  if(!S.seasonFlavorPending) return false;
  S.seasonFlavorPending=false;
  showSeasonFlavor(()=>{
    updateHUD();
    renderHotspots();
  });
  return true;
}

function updateLocBar(opts){
  const L=LOCS[S.loc]; if(!L) return;
  show('loc-bar',1);
  $('loc-name').textContent = L.name;
  $('loc-desc').textContent = L.desc||'';
  if(!opts?.skipStage && !S.freeRoam && stageSurface === 'vn' && stageState.loc !== S.loc){
    commitStage(reduceStage(stageState, { loc:S.loc, bgKey:opts?.skipBg ? stageState.bgKey : L.bg || 'bg-room' }));
  }
  if(!opts?.skipBg) setBG(L.bg||'bg-room', { stageApplied:true });
  bgmFreeRoam(L.bg||'bg-room', S.phase, S.loc); // 自由探索才按背景切音乐
  if(S.freeRoam) syncActionBarAvailability();
}
function enterLoc(id){
  const L=LOCS[id];
  if(!L||!L.unlock){ toast('还不能去那里'); sfx('bad'); return; }
  if(!phaseAreaAllowed(L.area)){ toast('这个阶段不能去那里'); sfx('bad'); return; }
  // 婴儿（<1岁）：不能自由移动（只能经 doBabyFuss 短暂被抱出）
  if(S.ageY < 1 && id !== 'nursery' && id !== 'ownroom'){ toast('你还太小，自己走不了。让家人抱你出去吧。'); sfx('bad'); return; }
  const moved = S.loc !== id;
  S.loc=id; if(L.tags?.includes('rest')) S.lastSafe=id;
  if(moved) sfx('footstep');
  updateLocBar(); clearPortraits();
  if(tryLocEgg(id)) return;
  // 自由探索入场保持单层悬浮底栏，待点击人物或触发事件再展开薄幕。
  enterFreeRoam({ deferGreeting: true });
}
const ROAM_PLACE_DETAIL = {
  nursery:'窗边的光很暖。', ownroom:'房间里很安静。', hallway:'走廊今天很安静。',
  parlor:'红茶刚泡好。', dining:'餐点还热着。', garden:'花园的风正好。',
  study:'书页上落着一小片阳光。', kitchen:'刚出炉的点心很香。', training:'风向正适合练习。',
  balcony:'露台的风有点凉。', chapel:'彩窗的光落在长椅上。', cellar:'这里比外面凉得多。',
  town:'街上比平时热闹。', beach:'海风把浪声送了过来。', dorm:'宿舍里难得安静。',
  library:'这里适合安静看书。', cafeteria:'今天的餐点闻起来不错。', water_class:'空气里带着一点淡淡的水汽。',
  ice_class:'教室里的温度刚刚好。', flowerhouse:'花坊的湿度正合适。', training_field:'训练场的风很干净。',
  memorial:'林间的树影安安静静地铺了一地。', auditorium:'礼堂里的回声很清楚。', jikan:'院里的炉火还温着。',
  chenglan_guild:'告示板前聚着交接任务的冒险者。',
  northforest:'林子里的风声不太安稳。', road:'今天的路上没有太多尘土。',
  ice_canyon:'风雪顺着峡谷口呼啸而过。'
};
function aliceCanSpeakInRoam(){
  if(typeof AI_PERSONAS !== 'undefined' && typeof AI_PERSONAS.canAliceSpeak === 'function'){
    return AI_PERSONAS.canAliceSpeak({age:S.ageY, year:S.year, month:S.month}, S.flags);
  }
  const [year, month] = STORY_START_DATES.s_child_days;
  return !!flag('ch_child_days') || dateAtLeast(year, month);
}

function roamGreetingText(charId, locId=S.loc){
  const a=S.ageY, n=CHARS[charId]?.short||charId;
  const detail=ROAM_PLACE_DETAIL[locId] || (LOCS[locId]?.name ? LOCS[locId].name+'今天很安静。' : '这里今天很安静。');
  switch(charId){
    case 'sophia': return a<1 ? '醒了吗？妈妈在。'+detail : a<6 ? '希尔维亚，想在这里待一会儿吗？'+detail : a<12 ? '希尔维亚，今天也来透透气吗？'+detail : '希尔维亚，难得见上一面，陪妈妈坐一会儿吧。'+detail;
    case 'beatrice': return a<1 ? '妹妹！看这里！'+detail : a<10 ? '希尔维亚！我正想找你！'+detail : '希尔维亚，来得正好！'+detail;
    case 'alice': return !aliceCanSpeakInRoam() ? '（她眨着蓝眼睛安静地望过来，朝你伸出小手。）'+detail : a<10 ? '……姐姐大人，你也来了。'+detail : '……姐姐大人。要一起待一会儿吗？'+detail;
    case 'claude': return a<6 ? '希尔维亚。看来你很喜欢这里。'+detail : '希尔维亚。既然来了，就别急着走。'+detail;
    case 'emma': return '希尔维亚！你也在这里！'+detail;
    case 'noelle': return '……来了？'+detail;
    case 'aino': return (locId==='ice_canyon' || flag('ch_distant_wind_1')) ? '……东侧风口刚巡完。'+detail : '……你来了。'+detail;
    case 'anna': return '希尔维亚同学，来得正好。'+detail;
    case 'hol': return '……嗯，你来了。'+detail;
    case 'charlotte': return '维斯特利亚。你来得倒巧。'+detail;
    case 'ajun': return '希尔维亚！正好碰见你！'+detail;
    case 'ji': return '来了？先歇口气。'+detail;
    case 'jilan': return '你来啦。'+detail;
    case 'masha': return '哟，渔，来接委托还是交材料？'+detail;
    default: return a<6 ? n+'弯下身向你打了声招呼。'+detail : n+'向你点了点头。'+detail;
  }
}
function roamGreetingQuarterKey(){
  return String(S.year||0)+':'+String(S.season||0);
}
function roamGreetingDismissed(charId){
  const all=flag('roam_greeting_dismissed');
  const quarter=all && typeof all==='object' ? all[roamGreetingQuarterKey()] : null;
  return !!(quarter && quarter[charId]);
}
function markRoamGreetingDismissed(charId){
  if(!charId) return;
  let all=flag('roam_greeting_dismissed');
  if(!all || typeof all!=='object' || Array.isArray(all)) all={};
  const key=roamGreetingQuarterKey();
  if(!all[key] || typeof all[key]!=='object') all[key]={};
  all[key][charId]=1;
  flag('roam_greeting_dismissed',all);
}
function maybeShowRoamGreeting(){
  const gs=$('game-screen'), tb=$('text-box'), action=$('action-bar'), choices=$('choices');
  if(!gs || gs.classList.contains('hidden')) return false;
  if(!S.freeRoam || S.phase==='prologue' || !document.body.classList.contains('roam')) return false;
  if(document.body.classList.contains('ui-hidden')) return false;
  if(!action || action.classList.contains('hidden')) return false;
  if(!tb || !tb.classList.contains('dialog-hidden')) return false;
  if(choices && choices.children.length) return false;
  const peeps=whoIsHere();
  if(!peeps.length) return false;
  const start=Math.abs((S.season||0)+S.ageY+String(S.loc||'').length)%peeps.length;
  for(let i=0;i<peeps.length;i++){
    const id=peeps[(start+i)%peeps.length];
    if(!roamGreetingDismissed(id)) return showRoamGreeting(id,S.loc);
  }
  return false;
}

function showRoamGreeting(charId, locId=S.loc){
  if(!charId || !CHARS[charId]) return false;
  resetDialogAdvanceState();
  const tb=$('text-box');
  const greeting=roamGreetingText(charId, locId);
  roamPromptDone=null;
  tb.classList.remove('season-flavor');
  setSpeaker(CHARS[charId].short, charId);
  setDialogRows(greeting);
  $('text').innerHTML=escapeText(greeting);
  setDialogHidden(false);
  tb.setAttribute('data-roam-prompt','greeting');
  tb.setAttribute('data-greeting-char',charId);
  document.querySelectorAll('#portraits .p-slot').forEach(el=>{
    if(el.classList.contains('hidden')) return;
    const active=el.getAttribute('data-char')===charId;
    el.classList.toggle('active',active);
    el.classList.toggle('dim',!active);
  });
  const detail = ROAM_PLACE_DETAIL[locId] || (LOCS[locId]?.name ? LOCS[locId].name + '今天很安静。' : '这里今天很安静。');
  const pureGreeting = greeting.endsWith(detail) ? greeting.slice(0, greeting.length - detail.length).trim() : greeting.trim();
  if(pureGreeting && (charId !== 'alice' || aliceCanSpeakInRoam()) && typeof window !== 'undefined' && window.VoiceEngine && typeof window.VoiceEngine.playInteractive === 'function'){
    window.VoiceEngine.playInteractive('roam_greet', charId, pureGreeting, { updateReplaySlot: true });
  }
  save();
  return true;
}

function ambientText(id){
  const map = {
    nursery: '熟悉的育婴室。床头有纱帐，雕花的天花板。阳光从缝隙漏进来，在被子上投下晃动的光斑。门外是长廊。',
    ownroom: '属于自己的房间。床铺干净整洁，书桌摆放整齐，窗外花园的微风偶尔吹进。从今往后，这里是独属于我的小小天地。',
    hallway: '长廊很长。墙上挂着穿甲胄的男人和华服的女人。窗外能看到庭院，远处有士兵巡逻。两侧有许多门。',
    parlor: '起居室里飘着红茶的香气。',
    garden: '花园的风带着花香。远处有园艺工在修剪。',
    study: '图书室的灰尘在光柱里跳舞。三千册书沉默地等待。',
    dining: '长桌上银器反着光。',
    kitchen: '厨房热气腾腾。点心的甜味让人安心。',
    training: '练武场的沙地被晒得发白。木剑架整齐排列。',
    balcony: '露台上吹着夜风。庭院的灯火像碎金。',
    chapel: '小礼拜堂很静。烛火轻轻摇。',
    cellar: '酒窖阴凉。橡木桶的气息沉甸甸的。',
    secret: '储藏室的墙砖……第三排，似乎有些松动。',
    dorm: '宿舍的床铺整齐。艾玛的布丁罐在桌上。',
    library: '图书馆的角落。靠墙双人桌空着一半。',
    cafeteria: '食堂人声嘈杂。布丁的香气在空气里。',
    clocktower: '钟塔顶层的风很大。视野里是整座学院。',
    flowerhouse: '花坊暖湿。角落里有一盆蓝色的小花。',
    ice_class: '冰系教室空荡荡。窗台上的石质台子很新。',
    memorial: '纪念林的树影婆娑。有一棵小树苗的石牌刻着三个名字。',
    jikan: '霁馆的院子安静。铁锅还在冒热气。',
    northforest: '北林的枯枝在头顶交错。空气里有魔物的气息。',
    auditorium: '大礼堂穹顶高远。长椅排列整齐，讲台上方挂着学院纹章。阳光从彩窗投下斑斓光斑。',
  };
  return map[id] || `（${LOCS[id]?.name||id}）`;
}

// action bar
document.getElementById('action-bar').onclick = e=>{
  const btn = e.target.closest('[data-act]'); if(!btn||!S.freeRoam||isRaisingAnimationPending()) return;
  const tb = $('text-box');
  if(tb && tb.getAttribute('data-roam-prompt') === 'greeting') dismissRoamPrompt();
  const act = btn.dataset.act;
  if(S.st <= 0 && ['talk','train','study','course','rest'].includes(act)){
    onStaminaExhausted();
    return;
  }
  sfx('click');
  if(act==='explore') openMap();
  else if(act==='talk') doTalk();
  else if(act==='train') doTrain();
  else if(act==='study') doStudy();
  else if(act==='course') doCourse();
  else if(act==='rest') doRest();
  else if(act==='item') openPanel('inv');
  else if(act==='encounter'){ if(typeof RelicsAndEvents!=='undefined'&&RelicsAndEvents.openRumorBoard) RelicsAndEvents.openRumorBoard(); }
  else if(act==='next') doNextTime();
};

function openMap(){
  closeHudMoreDrawer();
  const g=$('map-grid');
  if(!g) return;
  show('map-overlay',1);
  let renderedVisual = false;
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.renderVisualMap === 'function'){
    try {
      renderedVisual = window.RaisingHub.renderVisualMap(S) !== false;
    } catch(e){
      console.error('RaisingHub.renderVisualMap', e);
      renderedVisual = false;
    }
  }
  if(!renderedVisual){
    g.innerHTML='';
    const phaseLocs = Object.values(LOCS).filter(L=> {
      if(!L.unlock || !phaseAreaAllowed(L.area)) return false;
      // 逃亡（旅途/终章）后：学院与王都材料市场均不可再通过地图前往
      if((S.phase==='journey' || S.phase==='finale') && (L.area==='魔法大学' || L.id==='market')) return false;
      return true;
    });
    phaseLocs.forEach(L=>{
      // 婴儿（<1岁）：无法通过地图离开育婴室（只能点「闹着要出去」）
      if(S.ageY < 1 && L.id !== 'nursery' && L.id !== 'ownroom') return;
      const d=document.createElement('button');
      d.className='map-cell'+(S.loc===L.id?' here':'');
      d.innerHTML=`<span class="mc-icon">${uiIco(L.icon, 18)}</span>${L.name}<div class="mc-cost">${L.area}</div>${L.tags?.includes('egg')&&!S.eggs.includes(L.id)?'<div class="mc-tag">？</div>':''}`;
      d.onclick=()=>{
        if(S.loc===L.id){ toast('已经在这里了'); return; }
        if(S.ageY < 1){ toast('你还太小，不能自己走。让家人抱你出去吧。'); return; }
        show('map-overlay',0);
        enterLoc(L.id);
      };
      g.appendChild(d);
    });
  }
  const mapScroll = document.querySelector('#map-overlay .modal-scroll');
  if(mapScroll) mapScroll.scrollTop = 0;
  sfx('modal_open');
}
$('btn-map-close').onclick=()=>{ show('map-overlay',0); sfx('modal_close'); };

// 隐藏/显示全部 UI（沉浸模式）：点按钮隐藏，再点或按 Esc 恢复
function syncUiToggleBtn(hidden){
  const b = $('btn-ui'); if(!b) return;
  const tok = b.querySelector('.sr-icon-token');
  if(tok) tok.textContent = hidden ? '☀️' : '🌙';
  else b.textContent = hidden ? '☀️' : '🌙';
  b.classList.toggle('is-immersive', !!hidden);
}
function uiHide(){
  document.body.classList.add('ui-hidden');
  syncUiToggleBtn(true);
}
function uiShow(){
  document.body.classList.remove('ui-hidden');
  syncUiToggleBtn(false);
  if(S.freeRoam) maybeShowRoamGreeting();
}
function uiToggle(){
  document.body.classList.contains('ui-hidden') ? uiShow() : uiHide();
}
$('btn-ui').onclick=()=>{ sfx('ui_tick', { gain: 0.65 }); uiToggle(); };

function whoIsHere(){
  const loc=S.loc, ph=S.phase, tod=S.tod, a=S.ageY;
  const seasonKey = S.season;
  const preSeeded = !!(S.seasonChars && S.seasonChars[seasonKey] && Object.keys(S.seasonChars[seasonKey]).length > 0 && !S.seasonCharsMeta);
  if(!preSeeded && typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.getNpcsAtLoc === 'function'){
    try {
      const hubList = window.RaisingHub.getNpcsAtLoc(loc, S);
      if(Array.isArray(hubList)) return hubList;
    } catch(e){}
  }
  const list=[];
  const add=(id)=>{ if(id && !list.includes(id)) list.push(id); };

  // reset season chars at new season
  if(!S.seasonChars[seasonKey]) S.seasonChars[seasonKey] = {};

  function placeChar(id, possibleLocs){
    if(!id) return;
    let assigned = S.seasonChars[seasonKey][id];
    if(!assigned){
      const avail = possibleLocs.filter(l=>l===loc || true); // filter valid
      assigned = avail[Math.floor(Math.random()*avail.length)] || possibleLocs[0];
      S.seasonChars[seasonKey][id] = assigned;
    }
    if(assigned === loc) add(id);
  }

  if(ph==='prologue'||ph==='childhood'||ph==='youth'){
    if(loc==='nursery' || (loc==='ownroom' && a>=8)){ 
    const room = (loc==='ownroom' && a>=8) ? 'ownroom' : 'nursery';
    placeChar('sophia',[room,'parlor']); if(!flag('ch_beatrice_leaves')) placeChar('beatrice',[room,'parlor','garden']); if(dateAtLeast(2,9)) placeChar('alice',[room,'parlor']); 
  }
    if(loc==='parlor'){ placeChar('sophia',['parlor','nursery','dining']); if(!flag('ch_beatrice_leaves')) placeChar('beatrice',['parlor','garden']); if(dateAtLeast(2,9)) placeChar('alice',['parlor']); if(a>=1) placeChar('claude',['parlor','dining']); }
    if(loc==='dining'){ placeChar('sophia',['dining','parlor']); if(!flag('ch_beatrice_leaves')) placeChar('beatrice',['dining','parlor']); if(dateAtLeast(2,9)) placeChar('alice',['dining']); placeChar('claude',['dining','parlor']); }
    if(loc==='hallway'){ if(!flag('ch_beatrice_leaves')) placeChar('beatrice',['hallway','garden']); if(a>=0) placeChar('sophia',['hallway','parlor']); if(a>=3) placeChar('claude',['hallway']); if(dateAtLeast(2,9)) placeChar('alice',['hallway']); }
    if(loc==='garden'){ if(!flag('ch_beatrice_leaves')) placeChar('beatrice',['garden','hallway']); if(dateAtLeast(2,9)) placeChar('alice',['garden']); if(a>=4) placeChar('sophia',['garden']); }
    if(loc==='study'){ if(a>=1) placeChar('sophia',['study','hallway']); if(dateAtLeast(2,9)) placeChar('alice',['study']); if(a>=5) placeChar('claude',['study']); }
    if(loc==='training'){ if(a>=4 && !flag('ch_beatrice_leaves')) placeChar('beatrice',['training','garden']); if(a>=6) placeChar('claude',['training']); }
    if(loc==='kitchen'){ placeChar('sophia',['kitchen','dining']); if(a>=2) placeChar('beatrice',['kitchen']); }
    if(loc==='balcony'){ if(a>=2) placeChar('beatrice',['balcony','hallway']); if(dateAtLeast(2,9)) placeChar('alice',['balcony']); }
    if(loc==='chapel'){ placeChar('sophia',['chapel','hallway']); if(a>=4) placeChar('claude',['chapel']); }
    if(loc==='cellar'){ if(a>=6) placeChar('claude',['cellar']); }
    if(loc==='town'){ /* random passers */ }
    if(loc==='market' && ph==='academy'){ /* market only accessible from academy */ }
    if(loc==='beach'){ if(!flag('ch_beatrice_leaves')) placeChar('beatrice',['beach','town']); if(dateAtLeast(2,9)) placeChar('alice',['beach']); placeChar('sophia',['beach']); }
  }
  if(ph==='academy'){
    if(loc==='dorm'){ placeChar('emma',['dorm','cafeteria']); if(flag('met_noelle')) placeChar('noelle',['dorm','library']); if(dateAtLeast(14,3)) placeChar('alice',['dorm','cafeteria','library']); }
    if(loc==='library'||loc==='clocktower'){ placeChar('noelle',['library','cafeteria']); if(flag('met_noelle')) placeChar('emma',['library']); if(dateAtLeast(14,3)) placeChar('alice',['library','cafeteria','dorm']); }
    if(loc==='cafeteria'){ placeChar('emma',['cafeteria','dorm']); if(flag('met_noelle')) placeChar('noelle',['cafeteria']); if(flag('met_ajun')) placeChar('ajun',['cafeteria']); if(dateAtLeast(14,3)) placeChar('alice',['cafeteria','dorm','library']); }
    if(loc==='water_class'){ if(flag('met_noelle')) placeChar('noelle',['water_class','library']); placeChar('emma',['water_class']); placeChar('anna',['water_class','cafeteria']); }
    if(loc==='ice_class'||loc==='flowerhouse'){ if(flag('met_aino') && !flag('ch_ice_melt_1')) placeChar('aino',['ice_class','training_field']); placeChar('hol',['ice_class','library']); }
    if(loc==='training_field'){ if(flag('met_aino') && !flag('ch_ice_melt_1')) placeChar('aino',['training_field']); placeChar('beatrice',['training_field']); }
    if(loc==='memorial'){ placeChar('charlotte',['memorial']); if(flag('ch_tree')){ placeChar('beatrice',['memorial']); placeChar('alice',['memorial']); } }
    if(loc==='auditorium'){ placeChar('hol',['auditorium','ice_class']); placeChar('anna',['auditorium','water_class']); }
  }
  if(ph==='journey'||ph==='finale'){
    if(loc==='jikan' && !flag('ch_distant_wind_1')){ placeChar('ji',['jikan']); placeChar('jilan',['jikan']); }
    if(loc==='chenglan_guild'){ placeChar('masha',['chenglan_guild']); }
    if(loc==='northforest'){ /* monsters */ }
    if(loc==='road'){ /* travelers */ }
    if(loc==='ice_canyon' && flag('ch_distant_wind_1')) placeChar('aino',['ice_canyon']);
  }
  return list;
}

function doTalk(){
  const peeps = whoIsHere();
  if(!peeps.length){
    playLines([{text:'这里暂时没有可以交谈的人。\n换个房间，或到下个时段/季度再来看看。', freeRoam:true}]);
    return;
  }
  S.lastAction = 'talk';
  // 若只有一人，直接谈
  if(peeps.length===1){ talkTo(peeps[0]); return; }
  const choices = peeps.map(id=>({
    text:`和${CHARS[id]?.short||id}说话`,
    do:()=>talkTo(id)
  }));
  choices.push({text:'还是算了', do:()=>enterFreeRoam({ deferGreeting: true })});
  playLines([{text:'要和谁说话？', choices}]);
}

function talkTo(id){
  if(!id || !CHARS[id]){ toast('没有对话对象'); return; }
  let talked = flag('talked_today');
  if(!talked || typeof talked !== 'object') talked = {};
  // 同一人每天前3次都可聊，之后才提示聊够了
  const cnt = talked[id] || 0;
  if(cnt >= 3){
    playLines([{ch:id, text:`（和${CHARS[id].short}暂时没什么新话题了。下个季度再来吧。）`, freeRoam:true}]);
    return;
  }
  if(!spendST(1, { deferExhaustion: true })) return; // 交谈消耗1体力
  S.lastAction = 'talk';
  talked = Object.assign({}, talked, {[id]: cnt+1});
  flag('talked_today', talked);
  const mindBonus = Math.floor(((S.stats && S.stats.mind) || 0) / 25);
  const charmVal = (S.stats && S.stats.charm) || 0;
  const charmKnowBonus = Math.floor(charmVal / 30);
  know(id, 2 + Math.floor(Math.random()*4) + mindBonus + charmKnowBonus);
  if(charmVal >= 30 && (S.love[id] || 0) < 5 && Math.random() < Math.min(0.5, charmVal / 160)){
    love(id, 1);
  }
  if(S.mood != null) S.mood = clamp((S.mood || 0) + 2 + Math.floor(charmVal / 40), 0, 100);
  // 小幅气质/社交成长
  if(S.stats) addStat('charm', 1);
  const lines = talkLines(id);
  playStaminaActionLines(lines?.length ? lines : [
    {text:`（${CHARS[id].short}看了看你，什么也没说。空气有点微妙。）`}
  ]);
}

function talkLines(id){
  const a=S.ageY, n=CHARS[id]?.short||id;
  const pick = arr => arr[Math.floor(Math.random()*arr.length)];
  const wrap = (ch, lines) => lines; // already line objects

  const pools = {
    beatrice: a<1 ? [
      [{ch:'beatrice',emo:'normal',speaker:'贝阿特丽丝',text:'妹妹！妹妹！看我！——妈妈说要轻一点……那我轻轻的！'}, {text:'她用胖乎乎的手指戳戳我的脸，又怕弄疼，缩了回去。', love:'beatrice', loveD:1}],
      [{ch:'beatrice',emo:'normal',speaker:'贝阿特丽丝',text:'希尔维亚要快点长大！这样我们就能一起玩布偶了！'}, {text:'两岁的姐姐已经在发号施令了。', love:'beatrice', loveD:1}],
      [{ch:'beatrice',emo:'normal',speaker:'贝阿特丽丝',text:'这是我的妹妹！谁都不许抱走！'}, {text:'她张开小小的胳膊挡在床边，理直气壮。', love:'beatrice', loveD:1}],
    ] : [
      [{ch:'beatrice',emo:'normal',speaker:'贝阿特丽丝',text:a<6?'希尔维亚！看我转圈——哇！地板好滑！':'听好了！贝阿特丽丝大人今天的训练量翻倍！'}, {text:a<6?'姐姐摔了个屁股墩，又立刻爬起来，笑得没心没肺。':'她说完就兴冲冲地走了，带起的风差点把旁边的东西掀翻。', love:'beatrice', loveD:1}],
      [{ch:'beatrice',emo:'normal',speaker:'贝阿特丽丝',text:'妹妹要听姐姐的话！这是维斯特利亚家的规矩！……我刚定的。'}, {text:'理直气壮的样子意外地有说服力。大概只有她信。', love:'beatrice', loveD:1}],
      [{ch:'beatrice',emo:'normal',speaker:'贝阿特丽丝',text:a<10?'看好了！贝阿特丽丝大人的新招式再差一点就成功了！':'外交史的条款……希尔维亚你记性好，快帮我核对一下！'}, {text:a<10?'旁边的摆设今天也勉强活了下来。大概。':'她手里捏着写满批注的草稿，笔帽早被咬出了一排牙印。', love:'beatrice', loveD:1}],
      [{ch:'beatrice',emo:'normal',speaker:'贝阿特丽丝',text:'晚上好想吃涂满蜂蜜的松饼！贝阿特丽丝大人批准今天加餐！'}, {text:'她风风火火地盘算起来，眼睛亮得像刚发现宝藏。', love:'beatrice', loveD:1}],
      [{ch:'beatrice',emo:'normal',speaker:'贝阿特丽丝',text:'……希尔维亚。你要是被谁欺负了，告诉我。我罩着你。'}, {text:'语气难得认真。我点点头。', love:'beatrice', loveD:1, know:'beatrice', knowD:2}],
    ],
    alice: id==='alice' && !aliceCanSpeakInRoam() ? [
      [{text:'爱丽丝还太小，只会握住我的手指，眼睛亮亮的。', love:'alice', loveD:1}],
    ] : [
      [{ch:'alice',emo:'normal',speaker:'爱丽丝',text:'……姐姐大人。'}, {ch:'alice',emo:'happy',text:a<5?'……花，开了。':'……今天的风，很软。', love:'alice', loveD:1}],
      [{ch:'alice',emo:'shy',speaker:'爱丽丝',text:'……姐姐大人。可以……坐近一点吗。'}, {text:'她轻轻拉了拉我的袖子。动作轻得像怕惊动什么。', love:'alice', loveD:1, know:'alice', knowD:3}],
      [{ch:'alice',emo:'normal',speaker:'爱丽丝',text:a<8?'……请教我认字。':'……姐姐大人发呆的时候，在想什么？'}, {text:a<8?'她学得很快，快得有点犯规。':'我随口说「大地为什么会拉东西」。她眼睛亮了一下。', love:'alice', loveD:1, know:'alice', knowD:4}],
      [{ch:'alice',emo:'happy',speaker:'爱丽丝',text:'……贝阿特丽丝姐姐总是很有精神。……不过，我喜欢。'}, {text:'淡淡的语气，内容却意外地有自己的想法。', love:'alice', loveD:1}],
      [{ch:'alice',emo:'shy',speaker:'爱丽丝',text:'……姐姐大人今天也……很好看。'}, {text:'说完就低头。耳尖有一点点红。', love:'alice', loveD:1}],
    ],
    sophia: a<1 ? [
      [{ch:'sophia',emo:'normal',speaker:'索菲亚',text:'我的小宝贝……睡吧，妈妈在。'}, {text:'摇篮曲很轻。世界只剩下心跳和奶香。', love:'sophia', loveD:1}],
      [{ch:'sophia',speaker:'索菲亚',text:'眼睛是蓝的呢……像你父亲。'}, {text:'她用指背碰了碰我的脸颊。'}, {text:'我还不会说话，只能看她。', love:'sophia', loveD:1}],
    ] : [
      [{ch:'sophia',emo:'normal',speaker:'索菲亚',text:a<6?'希尔维亚，有好好吃饭吗？':'希尔维亚，最近有没有太拼命练魔法？'}, {text:'母亲的手拂过我的头发。很轻，很暖。', love:'sophia', loveD:1}],
      [{ch:'sophia',speaker:'索菲亚',text:'院子里的鸢尾开了。你父亲从前很喜欢。……别告诉他我说过。'}, {text:'她笑起来的时候，眼睛弯弯的。', love:'sophia', loveD:1, know:'sophia', knowD:3}],
      [{ch:'sophia',speaker:'索菲亚',text:'孩子们凑在一起的时候，家里最吵，也最像家。'}, {text:'我点点头。这句话我想记住。', love:'sophia', loveD:1, if:()=>flag('ch_alice_born')}],
      [{ch:'sophia',speaker:'索菲亚',text:'累了就靠一会儿。母亲还在。'}, {text:'靠在她身旁暖融融的，我几乎要睡着。', love:'sophia', loveD:1, st:2}],
    ],
    claude: a<1 ? [
      [{ch:'claude',speaker:'克劳德',text:'……手好小。'}, {text:'他的声音放得很低，像怕惊醒整座府邸。大手覆上我的额头，又赶紧收回。', love:'claude', loveD:1}],
    ] : [
      (a<8 ? [{ch:'claude',speaker:'克劳德',text:'希尔维亚。别学你姐姐爬柜子。'}, {text:'父亲的话总是很短。但每一句都像钉子一样稳。', love:'claude', loveD:1, know:'claude', knowD:2}] : [{ch:'claude',speaker:'克劳德',text:'希尔维亚。学业为重，遇上难处别一个人扛着，记得跟我说。', love:'claude', loveD:1, know:'claude', knowD:2}]),
      [{ch:'claude',speaker:'克劳德',text:'……你的眼睛，像你母亲呢。'}, {text:'他说完就清了清嗓子，装作望向别处。', love:'claude', loveD:1, know:'claude', knowD:3}],
      [{ch:'claude',speaker:'克劳德',text:'维斯特利亚的名字，不是拿来压人的。是拿来负责的。'}, {text:'我记住了。', love:'claude', loveD:1, know:'claude', knowD:2}],
      [{ch:'claude',speaker:'克劳德',text:'贝阿特丽丝又把花瓶……算了。你帮我看着点她。'}, {text:'公爵大人的太阳穴抽了一下。', love:'claude', loveD:1}],
    ],
    emma: [
      [{ch:'emma',speaker:'艾玛',text:'希尔维亚！！食堂今天有提拉米苏！！我可以吃你那份吗！'}, {text:'门槛是一份提拉米苏的朋友。很划算。', love:'emma', loveD:1}],
      [{ch:'emma',speaker:'艾玛',text:'你知道吗，我把笔记按颜色分类了！虽然不一定有用，但很好看！'}, {text:'光听描述，就能想象她那张书桌此刻有多壮观。', love:'emma', loveD:1}],
      [{ch:'emma',speaker:'艾玛',text:'……其实我有点想家。但一想到食堂的提拉米苏就还好！'}, {text:'她笑得很用力。我说下课陪她去买一份。', love:'emma', loveD:1, know:'emma', knowD:3}],
    ],
    noelle: [
      [{ch:'noelle',speaker:'诺艾儿',text:'……今天的笔记我多抄了一份。给你。'}, {text:'她把笔记递过来，自己低头看书。耳尖有点红。', love:'noelle', loveD:1, know:'noelle', knowD:3}],
      [{ch:'noelle',speaker:'诺艾儿',text:'图书馆第三排那本公式推导，第87页印错了。别信。'}, {text:'她说得像在汇报军情。', love:'noelle', loveD:1, know:'noelle', knowD:2}],
      [{ch:'noelle',speaker:'诺艾儿',text:'……家里来信了。我弟弟说想吃王都的糖。'}, {text:'她把信收进怀里，动作很轻。', love:'noelle', loveD:1, know:'noelle', knowD:4}],
      [{ch:'noelle',speaker:'诺艾儿',text:'你的字……还是那么难认。'}, {text:'这大概是她表达关心的方式。', love:'noelle', loveD:1}],
    ],
    aino: (S.loc==='ice_canyon' || flag('ch_distant_wind_1')) ? [
      [{ch:'aino',emo:'serious',speaker:'艾诺',text:'三号药箱的冰膜，今天匀了。'}, {text:'她摘下手套摸过箱沿，只点了点头，没多问一个字。', love:'aino', loveD:1, know:'aino', knowD:2}],
      [{ch:'aino',emo:'normal',speaker:'艾诺',text:'手背的伤，别沾生雪水。医官帐里有新熬的白藓膏。'}, {text:'她说完便转身去查箭垛，银白高马尾在风雪里晃了一下。', love:'aino', loveD:1, know:'aino', knowD:3}],
      [{ch:'aino',emo:'smile',speaker:'艾诺',text:'……伙房今晚有热麦汤。巡完东墙去领，别放凉了。'}, {text:'语气平淡得像在传达军令，却替我挡了一瞬风口吹来的碎雪。', love:'aino', loveD:1, know:'aino', knowD:2}],
      [{if:()=>!!(S.causal && (S.causal.clues?.polar_lily_bond || (S.causal.axes?.aino?.kinship||0)>=2)), ch:'aino',emo:'smile',speaker:'艾诺',text:'……冰膜毫无气泡。这种精细度，北境防线里难得一见。'}, {text:'她没有提起那株名为伊诺的北极铃兰，指尖却在箱沿左下角停了一瞬。', love:'aino', loveD:1, know:'aino', knowD:3}],
    ] : [
      [{ch:'aino',speaker:'艾诺',text:'你的冰，还有气泡。'}, {text:'她只说这一句。但周六训练场见——这是默认的。', love:'aino', loveD:1, know:'aino', knowD:2}],
      [{ch:'aino',speaker:'艾诺',text:'花坊的水，下午两点换。你若路过，带一壶冷的。'}, {text:'这是在邀请吗？用艾诺语翻译，大概是。', love:'aino', loveD:1, know:'aino', knowD:3}],
      [{ch:'aino',speaker:'艾诺',text:'……赫兰的雪，比这里像样。'}, {text:'她望着远处的天空，声音很轻。', love:'aino', loveD:1, know:'aino', knowD:2}],
    ],
    charlotte: [
      [{ch:'charlotte',speaker:'夏洛特',text:'维斯特利亚。别以为拿一次高分就了不起，下次榜单我一定会压过你。'}, {text:'她扬起下巴，耳根却微微泛红。', know:'charlotte', knowD:3, love:'charlotte', loveD:1}],
      [{ch:'charlotte',speaker:'夏洛特',text:'……别用那种眼神看我。我只是顺路，才不是特地来找你的。'}, {text:'嘴硬得像冰。', know:'charlotte', knowD:2, love:'charlotte', loveD:1}],
      [{ch:'charlotte',speaker:'夏洛特',text:'你姐姐的嗓门，全校都能听见。这是噪音污染。'}, {text:'她扇子一合，气鼓鼓得十分精致。', love:'charlotte', loveD:1}],
    ],
    ajun: [
      [{ch:'ajun',speaker:'阿琼',text:'希尔维亚！！要不要吃咖喱！！不辣的版本！！'}, {text:'他的热情大概来自巴依的阳光。', love:'ajun', loveD:1}],
      [{ch:'ajun',speaker:'阿琼',text:'地图！我这次没拿反！……大概。'}, {text:'他抬手指的方向正好和要去的路相反。', love:'ajun', loveD:1}],
      [{ch:'ajun',speaker:'阿琼',text:'沙之花给你看！——啊散了。再来一次！'}, {text:'金沙在掌心亮了一下，像短暂的夏天。', love:'ajun', loveD:1, know:'ajun', knowD:2}],
    ],
    helena: [
      [{ch:'helena',speaker:'海伦娜',text:'希尔维亚！刚才我看见天上的云像一只大绵羊！你看没看到！'}, {text:'她自带一盏灯，连说闲话都亮堂。', love:'helena', loveD:1}],
      [{ch:'helena',speaker:'海伦娜',text:'要写信哦！我会画很多笑脸！'}, {text:'照她这股热情，怕是过不了多久信纸一半都会画满笑脸。', love:'helena', loveD:1, know:'helena', knowD:2}],
    ],
    hol: [
      [{ch:'hol',speaker:'霍尔',text:'……嗯。下课。……还有十分钟？那就自习。'}, {text:'他翻了一页杂志。封面是《赫兰温泉指南》。', love:'hol', loveD:1}],
      [{ch:'hol',speaker:'霍尔',text:'你的冰球，气泡少了。继续。……别打扰我，这一章很重要。'}, {text:'他看的书和冰系教学毫无关系。', love:'hol', loveD:1, know:'hol', knowD:3}],
      [{ch:'hol',speaker:'霍尔',text:'……冰膜还行嘛。别光顾着凝大冰块，细活也得练。'}, {text:'他翻了一页关于赫兰植物的闲书，语气懒洋洋的。', love:'hol', loveD:1, know:'hol', knowD:4}],
    ],
    anna: [
      [{ch:'anna',speaker:'安娜',text:'希尔维亚同学，水膜的控制很稳定！不过实战中可以再大胆一些，别怕犯错。'}, {text:'她的语气一贯温柔和善，但每个要点都点得很准。', love:'anna', loveD:1}],
      [{ch:'anna',speaker:'安娜',text:'有什么不懂的随时来问我。我办公室在二楼，门从来不关。'}, {text:'她笑起来的时候，眼睛会弯成月牙。', love:'anna', loveD:1, know:'anna', knowD:3}],
      [{ch:'anna',speaker:'安娜',text:'你的水球术很有天赋。但记住，水不只是攻击——它也可以是保护。'}, {text:'她说这话的时候，语调格外认真。', love:'anna', loveD:1, know:'anna', knowD:4}],
    ],
    fashen: [
      [{ch:'fashen',speaker:'法神',text:'……维斯特利亚。你的成绩不错。但不要以为这样就够了。'}, {text:'她的气场压得人几乎站不直。', love:'fashen', loveD:1, know:'fashen', knowD:5}],
      [{ch:'fashen',speaker:'法神',text:'你叔叔欠我钱。下次见面替我催他。'}, {text:'……原来这就是神级强者的日常吗。', love:'fashen', loveD:1, know:'fashen', knowD:3}],
    ],
    ji: [
      [{ch:'ji',speaker:'霁馆主',text:'来都来了——练三组步法？还是先吃饭？今天的粥没糊。大概。'}, {text:'他说「大概」的时候我选择了练剑。', love:'ji', loveD:1}],
      [{ch:'ji',speaker:'霁馆主',text:'剑不是锤子。你在拧毛巾。再松。'}, {text:'我松了。竹剑轻了半两。', love:'ji', loveD:1, know:'ji', knowD:2}],
      [{ch:'ji',speaker:'霁馆主',text:'……院里架子上那把铁剑跟了我三十年。以后你若走远路，说不定用得上。'}, {text:'他笑纹很深，像年轮。', love:'ji', loveD:1, know:'ji', knowD:3}],
    ],
    jilan: [
      [{ch:'jilan',speaker:'霁岚',text:'你回来啦！北林怎么样？——啊你胳膊又挂彩了，我帮你上药！'}, {text:'她的力道依旧工业级。', love:'jilan', loveD:1}],
      [{ch:'jilan',speaker:'霁岚',text:'紫蝴蝶！今天也在！好看吧！我自己买的！'}, {text:'和她褪色的练功服形成奇妙对比。', love:'jilan', loveD:1}],
      [{ch:'jilan',speaker:'霁岚',text:'……其实我希望更多人来学剑。馆里太安静了。'}, {text:'她笑着说，眼神却轻轻暗了一瞬。', love:'jilan', loveD:1, know:'jilan', knowD:3}],
    ],
    reno: [
      [{ch:'reno',speaker:'雷纳德',text:'哟，小怪物。最近没把家里的地板冻裂吧？'}, {text:'叔叔懒洋洋地靠着门框，靴子上又是泥。', love:'reno', loveD:1}],
      [{ch:'reno',speaker:'雷纳德',text:'北方的雪狼像滚动的雪球。真的。骗你是小狗。'}, {text:'他比划的长度越来越离谱。', love:'reno', loveD:1, know:'reno', knowD:2}],
    ],
    yaoshen: [
      [{ch:'yaoshen',speaker:'药神',text:'小公主还好吗？药瓶可别打开哦。'}, {text:'他笑起来皱纹堆在一起，像一枚温热的章。', love:'yaoshen', loveD:1}],
    ],
    huke: [
      [{ch:'huke',speaker:'虎克',text:'银色头发的姐姐！我记住你了！我以后也要考魔法大学！'}, {text:'他挺起小小的胸膛。像一只认真的雀。', love:'huke', loveD:1}],
    ],
    masha: [
      [{ch:'masha',speaker:'玛莎',text:'北林深处最近不太平，看见带霜脊的影豺脚印就赶紧撤，别硬撑。'}, {text:'她啪嗒啪嗒拨着算盘，头也不抬地叮嘱了一句。', know:'masha', knowD:3}],
      [{ch:'masha',speaker:'玛莎',text:'你交上来的战利品切口倒是利索，一点没损品相，省了我不少核验工夫。'}, {text:'她麻利地数出几枚银币推过柜台。', know:'masha', knowD:3}],
      [{ch:'masha',speaker:'玛莎',text:'霁馆那爷俩人不错，就是霁馆主做饭的动静，隔着两条街都能闻见糊味。'}, {text:'玛莎摇着头笑了一声，在登记册上打了个勾。', know:'masha', knowD:2}],
    ],
    lein: [
      [{ch:'lein',speaker:'莱恩',text:'哟，渔！走商这阵子我可摸熟了好几家便宜又干净的驿站——师父说我总算不至于迷路了！'}, {text:'他笑得眉眼舒展，指间不知何时又折好一只草叶小船。', love:'lein', loveD:1, know:'lein', knowD:3}],
      [{ch:'lein',speaker:'莱恩',text:'水壶带够了吗？北边风干，喝一口冷水比什么都管用！'}, {text:'还是那个习惯先递水的爽朗学徒。', love:'lein', loveD:1, know:'lein', knowD:2}],
    ],
    peilin: [
      [{ch:'peilin',speaker:'沛霖',text:'茶凉了再续。出门在外，账算明白，路走稳当，比什么豪言壮语都靠得住。'}, {text:'他端着粗瓷茶盏，眉目沉稳得仿佛连外头的风声都慢了半拍。', love:'peilin', loveD:1, know:'peilin', knowD:3}],
      [{ch:'peilin',speaker:'沛霖',text:'莱恩那小子走南闯北话多，心肠倒是实诚。若在苏秦遇上难处，去琅泽报沛记药行的名号便好。'}, {text:'说完他又恢复那副淡然谈价的商贾神色，像只随口提了句天气。', love:'peilin', loveD:1, know:'peilin', knowD:3}],
    ],
  };

  const pool = pools[id];
  if(pool && pool.length){
    // 过滤掉首行带 if 条件且当前不满足的对话组（如"三姐妹"需爱丽丝出生后才可聊）
    const eligible = pool.filter(g=> !(g[0] && typeof g[0].if === 'function') || g[0].if());
    const source = (eligible && eligible.length) ? eligible : pool;
    const lines = pick(source).map(L=>{
      // deep copy plain objects
      const copy = Object.assign({}, L);
      if(copy && (copy.ch || copy.speaker)) copy._voiceKind = 'roam_talk';
      return copy;
    });
    return lines;
  }
  return [{text:`和${n}聊了一会儿。风从窗外进来，把话尾吹散了。`, know:id, knowD:2}];
}


// ========== 养成四维 & 课程体系 ==========
const STAT_LABEL = {body:'体能', mind:'心智', mana:'魔力适性', charm:'气质'};
const COURSES = {
  // 家庭
  home_letters:{id:'home_letters', name:'识字与礼仪', phase:['childhood','youth'], teacher:'家庭教师', needAge:1,
    stat:{mind:2, charm:1}, st:2, desc:'字母、贵族礼仪与基础算术。', skillAt:3, skill:{id:'etiquette', name:'贵族仪态', type:'passive', desc:'交涉与正式场合检定小幅提升。'}},
  home_mana:{id:'home_mana', name:'魔力导引', phase:['childhood','youth'], teacher:'自学/藏书', needAge:3, needFlag:'mana_awakened',
    stat:{mana:3, mind:1}, st:3, desc:'冥想、水球与冰晶塑形。', skillAt:2, skill:{id:'water_ball', name:'水球术', type:'active', desc:'凝聚水球进行攻击或取物。'}},
  home_sword:{id:'home_sword', name:'剑术启蒙', phase:['youth'], teacher:'剑术教官', needAge:5,
    stat:{body:3}, st:3, desc:'木剑基本架势与步法。', skillAt:3, skill:{id:'basic_guard', name:'基本防御架', type:'passive', desc:'物抗小幅提升。'}},
  // 学院
  uni_theory:{id:'uni_theory', name:'魔法理论', phase:['academy'], teacher:'通识教授', needAge:12,
    stat:{mind:3, mana:1}, st:2, desc:'梅林定律、阻率与构造。', skillAt:2, skill:{id:'theory_note', name:'理论笔记', type:'passive', desc:'学习类收益+10%。'}},
  uni_water:{id:'uni_water', name:'水系实操', phase:['academy'], teacher:'安娜·贝尔', needAge:12,
    stat:{mana:3, body:1}, st:3, desc:'控制、塑形与防御水膜。', skillAt:2, skill:{id:'water_veil_s', name:'水膜', type:'active', desc:'短时水膜防御。'}},
  uni_ice:{id:'uni_ice', name:'冰系精修', phase:['academy'], teacher:'霍尔', needAge:12,
    stat:{mana:4}, st:3, desc:'球形凝冰、冰墙生根。', skillAt:2, skill:{id:'ice_sphere', name:'完美冰球', type:'passive', desc:'冰系塑形稳定性提升。'}},
  // 霁馆（离开澄岚前）
  dojo_foot:{id:'dojo_foot', name:'步法', phase:['journey'], teacher:'霁馆主', needAge:13, forbidFlag:'ch_distant_wind_1',
    stat:{body:4}, st:3, desc:'生根、横移、走着砍。', skillAt:2, skill:{id:'root_step', name:'生根步', type:'passive', desc:'被击退距离减少。'}},
  dojo_blade:{id:'dojo_blade', name:'挥剑', phase:['journey'], teacher:'霁馆主', needAge:13, forbidFlag:'ch_distant_wind_1',
    stat:{body:3, mana:1}, st:3, desc:'不用力的送刀，剑是活的。', skillAt:2, skill:{id:'soft_cut', name:'送刀', type:'active', desc:'低耗刀势，附带少量魔力。'}},
  // 北行与赫兰前线（离开霁馆后）
  border_blade:{id:'border_blade', name:'覆冰剑技', phase:['journey','finale'], teacher:'自修·实战', needAge:15, needFlag:'ch_distant_wind_1',
    stat:{body:3, mana:2}, st:3, desc:'将极薄钢冰贴合乌木铁刃，锤炼拔剑与收力。', skillAt:2, skill:{id:'frost_edge', name:'覆冰锋', type:'passive', desc:'剑刃覆薄冰，近战衔接更敏锐。'}},
  helan_tactics:{id:'helan_tactics', name:'冻土防务', phase:['journey','finale'], teacher:'艾诺', needAge:15, needFlag:'ch_distant_wind_1',
    stat:{mana:3, mind:2}, st:3, desc:'与机动防卫队演练窄道控场与隔空凝冰。', skillAt:2, skill:{id:'instant_ice', name:'隔空凝冰', type:'active', desc:'跳过手部节点直接凝冰截击，高概率冰冻。'}},
};

// 四维定额增减（剧情 / 商店 / 抉择等固定奖励）：一位小数，上限 999，不受偏离系数影响
function addStat(k, v){
  if(!S.stats) S.stats = {body:5, mind:15, mana:10, charm:12};
  const prev = Number(S.stats[k]) || 0;
  if(typeof Growth !== 'undefined') Growth.applyDims(S, {[k]: Number(v) || 0});
  else S.stats[k] = Math.min(999, Math.max(0, prev + (Number(v) || 0)));
  const next = Number(S.stats[k]) || 0;
  if(next > prev){
    sfx('stat_gain');
    if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.onStatGain === 'function'){
      try { window.RaisingHub.onStatGain(k, Math.round((next - prev)*10)/10, next); } catch(e){}
    }
  }
}
// 四维显示：面板只显示整数
function statInt(v){ return Math.floor((Number(v) || 0) + 1e-9); }
function fmtGain(v){ const n = Math.round((Number(v)||0)*10)/10; return (n >= 0 ? '+' : '') + n.toFixed(1); }
// 课程修习阶段：入门 / 熟练 / 精通
function courseStageName(lv){ lv = Number(lv) || 0; return lv >= 4 ? '精通' : (lv >= 2 ? '熟练' : '入门'); }

// ========== 训练行动目录（养成手段唯一事实源；actionId 与 RaisingPixelAnim 过场动画约定一致） ==========
// tier：small=少量(体力1) / medium=中量(体力2) / large=大量(体力3，较耗悠闲度)；dims=各四维分配权重
const TRAIN_ACTIONS = {
  meditate:{id:'meditate', cat:'magic', name:'魔力冥想', tier:'small', dims:{mana:1}, leisure:0, bonusAffinity:true,
    desc:'躺着也能练。闭眼把魔力沿回路慢慢转一圈。', ok:()=>S.ageY>=1, where:L=>tagOf(L,'train')||tagOf(L,'rest')},
  shape:{id:'shape', cat:'magic', name:'元素塑形', tier:'medium', dims:{mana:0.85, mind:0.15}, leisure:-4, bonusAffinity:true,
    desc:'凝水成球，再一层层冻成冰晶。', ok:()=>flag('mana_awakened')||S.ageY>=4, where:L=>tagOf(L,'train')},
  control:{id:'control', cat:'magic', name:'魔力制御特训', tier:'large', dims:{mana:1}, leisure:-8, bonusAffinity:true,
    desc:'压着魔力输出反复收放，累，但长进快。', ok:()=>(flag('mana_awakened')||S.ageY>=4) && S.ageY>=6, where:L=>tagOf(L,'train')},
  run:{id:'run', cat:'body', name:'晨跑', tier:'small', dims:{body:1}, leisure:0,
    desc:'绕着场地慢跑几圈，出一身薄汗。', ok:()=>S.ageY>=3, where:L=>tagOf(L,'train')},
  sword:{id:'sword', cat:'body', name:'剑术基础', tier:'medium', dims:{body:1}, leisure:-4,
    desc:'架势、劈砍、收剑，一招一式地磨。', ok:()=>S.ageY>=5,
    where:L=>['training','training_field','jikan','ice_canyon'].includes(L.id)},
  footwork:{id:'footwork', cat:'body', name:'霁馆步法', tier:'medium', dims:{body:0.9, mind:0.1}, leisure:-4, teacher:1.15,
    desc:'生根、横移、走着砍。老霁在旁边看着。', ok:()=>flag('arrived_jikan') && !flag('ch_distant_wind_1'), where:L=>L.id==='jikan'},
  field:{id:'field', cat:'body', name:'野外实战', tier:'large', dims:{body:0.75, mana:0.25}, leisure:-8,
    desc:'在魔物出没的地方真刀真枪地练。', ok:()=>true, where:L=>['northforest','ice_canyon'].includes(L.id)},
  read:{id:'read', cat:'mind', name:'读书', tier:'small', dims:{mind:1, mana:0.1}, leisure:0, learn:true,
    desc:'翻开书页。梅林三大定律、亲和与魔导阻率……', ok:()=>S.ageY>=2, where:L=>tagOf(L,'study')},
  cram:{id:'cram', cat:'mind', name:'考前突击', tier:'large', dims:{mind:1, mana:0.15}, leisure:-8, learn:true,
    desc:'灯下摊开笔记，一口气啃完整章。', ok:()=>S.phase==='academy', where:L=>tagOf(L,'study')},
  etiquette:{id:'etiquette', cat:'social', name:'礼仪练习', tier:'medium', dims:{charm:1}, leisure:-3,
    desc:'行礼、步态、用餐礼节。', ok:()=>S.ageY>=3 && !['academy','journey','finale'].includes(S.phase), where:()=>true},
  family:{id:'family', cat:'social', name:'陪伴家人', tier:'small', dims:{charm:1}, leisure:8,
    desc:'在起居室陪家人说说话，心情会好起来。', ok:()=>S.ageY>=1 && !['academy','journey','finale'].includes(S.phase), where:()=>true},
  tea_party:{id:'tea_party', cat:'social', name:'茶会', tier:'medium', dims:{charm:1}, leisure:4,
    desc:'同学间的小茶会，话题与仪态都要照顾到。', ok:()=>S.phase==='academy', where:()=>true},
};
function tagOf(L, tag){ return !!(L && L.tags && L.tags.includes(tag)); }
function trainActionSpec(a, extraBonus){
  let bonus = extraBonus || 1;
  if(a.bonusAffinity && (S.affinity||[]).some(x=>x==='ice'||x==='water')) bonus *= 1.1;
  if(a.teacher) bonus *= a.teacher;
  if(a.learn && hasSkill('theory_note')) bonus *= 1.1;
  return { id:a.id, tier:a.tier, dims:a.dims, bonus, learn:!!a.learn };
}
function trainActionsHere(cats){
  const L = LOCS[S.loc] || {};
  return Object.values(TRAIN_ACTIONS).filter(a=>(!cats || cats.includes(a.cat)) && a.ok() && a.where(L));
}
function trainTierLabel(tier){ return (typeof Growth !== 'undefined' && Growth.P.tiers[tier]) ? Growth.P.tiers[tier].label : tier; }
function trainTierSt(tier){ return (typeof Growth !== 'undefined' && Growth.P.tiers[tier]) ? Growth.P.tiers[tier].st : 2; }
function trainChoiceText(a){
  return a ? a.name : '';
}
function adjustLeisureSafe(d){
  if(!d) return;
  S.leisure = Math.max(0, Math.min(100, Math.round((Number(S.leisure) || 75) + d)));
  S.mood = S.leisure;
}
function buildTrainResultTags(a, pre, extraBonus){
  const tags = [];
  if(pre && pre.mood > 1.001) tags.push({ tone: 'pos', label: `惬意 +${Math.round((pre.mood - 1) * 100)}%` });
  else if(pre && pre.mood < 0.999) tags.push({ tone: 'neg', label: `小倦 -${Math.round((1 - pre.mood) * 100)}%` });
  if(pre && pre.fresh < 0.999) tags.push({ tone: 'warn', label: `本季再练 ${Math.round(pre.fresh * 100)}%` });
  if(a && a.bonusAffinity && (S.affinity || []).some(x => x === 'ice' || x === 'water')) tags.push({ tone: 'bonus', label: '冰水亲和 +10%' });
  const teacherMul = (Number(extraBonus) || 1) > 1.01 ? Number(extraBonus) : (Number(a && a.teacher) || 1);
  if(teacherMul > 1.01) tags.push({ tone: 'bonus', label: `名师指点 +${Math.round((teacherMul - 1) * 100)}%` });
  if(a && a.learn && hasSkill('theory_note')) tags.push({ tone: 'bonus', label: '理论笔记 +10%' });
  if(a && a.leisure > 0) tags.push({ tone: 'pos', label: `悠闲 +${a.leisure}` });
  else if(a && a.leisure < 0) tags.push({ tone: 'flat', label: `悠闲 ${a.leisure}` });
  return tags;
}
// Hold the queue for an entire schedule, including transitions between clips.
let raisingAnimationPending = null;
function isRaisingAnimationPending(){ return !!raisingAnimationPending; }

function getEnabledRaisingAnimationEngine(){
  const engine = typeof window !== 'undefined' && window.RaisingPixelAnim;
  return typeof engine?.play === 'function' && engine.isEnabled?.() ? engine : null;
}
function raisingRestScene(loc = S.loc){
  const place = LOCS[loc];
  if(place?.tags?.includes('rest') && place.bg?.split(' ').includes('bg-room')) return 'bedroom';
}
function queueRaisingAnimation(clips, cancelSignal, allowSkipAll){
  const engine = getEnabledRaisingAnimationEngine();
  if(!engine || !clips.length || cancelSignal?.aborted) return null;
  const state = S;
  const controller = new AbortController();
  const signal = controller.signal;
  const skipAll = ()=>controller.abort();
  cancelSignal?.addEventListener('abort', skipAll, {once:true});

  const animation = Promise.resolve(raisingAnimationPending).then(async ()=>{
    for(const {id, tier='medium', gains, scene, mount, title} of clips){
      if(signal.aborted || S !== state || !engine.isEnabled()) break;
      try {
        await engine.play(id, {
          tier, age:state.ageY, gains, scene, mount, signal, title,
          skipAll:allowSkipAll && clips.length > 1 ? skipAll : undefined
        });
      } catch(error) {
        console.error('RaisingPixelAnim.play', id, error);
      }
    }
  }).finally(()=>{
    cancelSignal?.removeEventListener('abort', skipAll);
    if(raisingAnimationPending === animation) raisingAnimationPending = null;
  });
  raisingAnimationPending = animation;
  return animation;
}
function playRaisingAnimation(id, tier = 'medium', gains = {}, {mount, signal, scene} = {}){
  return queueRaisingAnimation([{id, tier, gains, scene, mount}], signal, false);
}
function playRaisingAnimationSequence(clips, cancelSignal){
  return queueRaisingAnimation(clips, cancelSignal, true);
}

function afterRaisingAnimation(animation, done){
  if(!animation) return done();
  const state = S;
  return animation.then(()=>{ if(S === state) return done(); });
}

// 训练落地：返回结果描述（具体数值，一位小数）与结构化浮笺因子
function applyTrainAction(a, extraBonus, opts){
  const pre = Growth.previewGain(S, trainActionSpec(a, extraBonus));
  const res = Growth.doTraining(S, trainActionSpec(a, extraBonus));
  adjustLeisureSafe(a.leisure);
  const parts = Object.entries(res.applied).map(([k,d])=>`${STAT_LABEL[k]} ${fmtGain(d.delta)}（现 ${statInt(d.to)}）`);
  const notes = [];
  if(pre.mood > 1.001) notes.push(`心情很好，收益 +${Math.round((pre.mood-1)*100)}%`);
  else if(pre.mood < 0.999) notes.push(`有些疲惫，收益 -${Math.round((1-pre.mood)*100)}%`);
  if(pre.fresh < 0.999) notes.push(`本季重复练习，收益 ${Math.round(pre.fresh*100)}%`);
  const resultTags = buildTrainResultTags(a, pre, extraBonus);
  sfx('stat_gain');
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.onStatGain === 'function'){
    Object.entries(res.applied).forEach(([k,d])=>{ try { window.RaisingHub.onStatGain(k, d.delta, d.to); } catch(e){} });
  }
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.recordSeasonAction === 'function'){
    try { window.RaisingHub.recordSeasonAction(a.name, parts.join('，')); } catch(e){}
  }
  updateHUD();
  const animation = opts?.noAnim ? null : playRaisingAnimation(
    a.cat === 'course' ? 'lecture' : a.id, a.tier,
    Object.fromEntries(Object.entries(res.applied).filter(([,d])=>d.delta).map(([k,d])=>[k,d.delta]))
  );
  return { parts, notes, applied: res.applied, preview: pre, resultTags, animation };
}
function runTrainAction(id){
  if(isRaisingAnimationPending()) return;
  const a = TRAIN_ACTIONS[id]; if(!a) return;
  const stCost = trainTierSt(a.tier);
  if(!spendST(stCost, { deferExhaustion: true })) return;
  S.lastAction = a.cat === 'mind' ? 'study' : 'train';
  const lines = [{text:a.desc}];
  // 魔力初感（与原著一致：3 岁后首次修行魔力时觉醒）
  if(a.cat==='magic' && !flag('mana_awakened') && S.ageY>=3){
    lines.push({text:'——身体里有什么在流动。', flag:'mana_awakened', task:'mana_sense', ach:'lazy_genius'});
  }
  const extraTags = [];
  if(a.id==='field'){
    const moneyGain = WalletEconomy.legacy(S.loc==='ice_canyon' ? 8 : 5);
    const expGain = S.loc==='ice_canyon' ? 55 : 40;
    lines.push({text: S.loc==='ice_canyon' ? '顶着峡谷风口演练覆冰斩击，顺手清除了逼近外哨的冻土魔物。' : '顺便清理了附近的魔物。', money: moneyGain,
      do:()=>{ addExp(expGain); }});
    extraTags.push({ tone: 'bonus', label: `实战经验 +${expGain}` }, { tone: 'pos', label: `报酬 +${WalletEconomy.format(moneyGain)}` });
  }
  if(a.id==='read' && S.loc==='library' && whoIsHere().includes('noelle')) know('noelle', 2);
  const r = applyTrainAction(a);
  return afterRaisingAnimation(r.animation, ()=>{
    if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.showRaisingResultToast === 'function'){
      const iconByCat = { magic: 'crystal', body: 'sword', mind: 'book', social: 'ribbon' };
      try {
        window.RaisingHub.showRaisingResultToast({
          title: a.name,
          icon: iconByCat[a.cat] || 'spark',
          stDelta: -stCost,
          applied: r.applied,
          tags: (r.resultTags || []).concat(extraTags)
        });
      } catch(e){}
    }
    playStaminaActionLines(lines);
  });
}
function openTrainMenu(cats, emptyText, prompt){
  const mode = (Array.isArray(cats) && cats.length === 1 && cats[0] === 'mind')
    ? 'study'
    : ((Array.isArray(cats) && cats.length === 1 && cats[0] === 'social') ? 'social' : 'train');
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.openRaisingActionSheet === 'function'){
    window.RaisingHub.openRaisingActionSheet(mode);
    return;
  }
  const list = trainActionsHere(cats);
  if(!list.length){ playLines([{text:emptyText, freeRoam:true}]); return; }
  const choices = list.map(a=>({ text: a.name, do:()=>runTrainAction(a.id) }));
  choices.push({text:'取消', do:()=>enterFreeRoam({ deferGreeting: true })});
  playLines([{text:prompt || '要进行哪一项研习？', choices}]);
}
function courseProgress(id, exp, notify = show=>show()){
  if(!S.courses) S.courses = {};
  const c = COURSES[id]; if(!c) return;
  const raw = S.courses[id];
  const st = (raw && typeof raw === 'object') ? raw : {lv: Number(raw) || 0, exp: 0};
  const mul = hasSkill('theory_note') ? 1.1 : 1;
  st.exp += Math.max(1, Math.round((Number(exp) || 0) * mul));
  let leveled = false;
  while(st.exp >= 10 + st.lv*5){
    st.exp -= 10 + st.lv*5;
    st.lv++;
    leveled = true;
    const level = st.lv;
    notify(()=>toast(`课程进阶：${c.name} Lv.${level}`));
    if(c.skill && st.lv >= (c.skillAt||3) && !hasSkill(c.skill.id) && !(S.skillsLearned||[]).includes(c.skill.id)){
      addSkill(c.skill.id);
      S.skillsLearned = S.skillsLearned || [];
      S.skillsLearned.push(c.skill.id);
      notify(()=>sysPopup('学会技能', `「${c.skill.name}」<br>${c.skill.desc}`));
    }
  }
  if(leveled) notify(()=>sfx('level'));
  S.courses[id] = st;
}
function availableCourses(){
  return Object.values(COURSES).filter(c=>{
    if(c.needAge!=null && S.ageY < c.needAge) return false;
    if(c.needFlag && !flag(c.needFlag)) return false;
    if(c.forbidFlag && flag(c.forbidFlag)) return false;
    if(c.id.startsWith('dojo_') && (flag('ch_distant_wind_1') || S.loc==='ice_canyon')) return false;
    if(c.phase && !c.phase.includes(S.phase) && !(S.phase==='youth' && c.phase.includes('childhood'))) return false;
    // phase map
    const ph = S.phase;
    if(ph==='prologue' || ph==='childhood') return c.phase.includes('childhood') || c.phase.includes('youth');
    if(ph==='youth') return c.phase.includes('youth') || c.phase.includes('childhood');
    if(ph==='academy') return c.phase.includes('academy');
    if(ph==='journey' || ph==='finale') return c.phase.includes('journey');
    return true;
  });
}
function doCourse(){
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.openRaisingActionSheet === 'function'){
    window.RaisingHub.openRaisingActionSheet('course');
    return;
  }
  const list = availableCourses();
  if(!list.length){
    playLines([{text:'目前没有可上的课程。随着年龄与阶段推进会解锁。', freeRoam:true}]);
    return;
  }
  const choices = list.map(c=>({ text: c.name, do:()=>takeCourse(c.id) }));
  choices.push({text:'取消', do:()=>enterFreeRoam({ deferGreeting: true })});
  playLines([{text:'要上哪一门课？', choices}]);
}
function courseTeacherCharId(teacherName){
  const map = {
    '家庭教师':'teacher', '自学/藏书':null, '剑术教官':'instructor',
    '通识教授':'lecturer', '安娜·贝尔':'anna', '霍尔':'hol',
    '霁馆主':'ji', '艾诺':'aino', '自修·实战':null,
  };
  return map[teacherName] || null;
}

// 课程：有老师指导，单次收益高于自主训练（×1.2），并积累修习进度（入门 → 熟练 → 精通），进度达标领悟技能
function courseTier(c){ return (c.st||2) >= 3 ? 'large' : 'medium'; }
function courseAction(c){
  const tot = Object.values(c.stat||{}).reduce((s,v)=>s+v,0) || 1;
  const dims = {}; Object.entries(c.stat||{}).forEach(([k,v])=>{ dims[k] = v / tot; });
  return { id:'course_'+c.id, cat:'course', name:c.name, tier:courseTier(c), dims, leisure:-6, learn:true,
    bonusAffinity: !!(c.stat && c.stat.mana) };
}
function takeCourse(id){
  if(isRaisingAnimationPending()) return;
  const c = COURSES[id]; if(!c) return;
  const a = courseAction(c);
  const stCost = trainTierSt(a.tier);
  if(!spendST(stCost, { deferExhaustion: true })) return;
  S.lastAction = 'course';
  const beforeLv = (S.courses && S.courses[id] && S.courses[id].lv) || 0;
  const r = applyTrainAction(a, 1.2);
  courseProgress(id, 5 + Math.floor(statInt(S.stats.mind)/20), show=>afterRaisingAnimation(r.animation, show));
  return afterRaisingAnimation(r.animation, ()=>{
    const cState = (S.courses && S.courses[id]) || { lv: 0, exp: 0 };
    const lv = cState.lv || 0;
    const need = 10 + lv * 5;
    if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.showRaisingResultToast === 'function'){
      try {
        window.RaisingHub.showRaisingResultToast({
          title: c.name,
          icon: 'book',
          stDelta: -stCost,
          applied: r.applied,
          course: { stage: courseStageName(lv), lv, exp: cState.exp || 0, need, leveled: lv > beforeLv },
          tags: r.resultTags || []
        });
      } catch(e){}
    }
    const teacherCharId = courseTeacherCharId(c.teacher);
    const lines = [];
    if(teacherCharId){
      lines.push({ch:teacherCharId, speaker:c.teacher, text:`「${c.name}」——${c.desc}`});
    } else {
      lines.push({text:`在${c.teacher}的研习中反复揣摩「${c.name}」：${c.desc}`});
    }
    playStaminaActionLines(lines);
    updateHUD();
  });
}


function doTrain(){
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.openRaisingActionSheet === 'function'){
    window.RaisingHub.openRaisingActionSheet('train');
    return;
  }
  const here = trainActionsHere(['magic','body']);
  if(!here.length){
    playLines([{text:'这里不适合修行。去花园、练武场或训练场吧。', freeRoam:true}]); return;
  }
  if(S.sickUntil > S.dayCount){
    playLines([{text:'你还在生病状态中，是否继续修行？', choices:[
      {text:'继续修行', do:()=>{ if(!spendST(3, { deferExhaustion: true })) return; S.lastAction = 'train'; triggerSickPlot(); }},
      {text:'取消', do:()=>enterFreeRoam({ deferGreeting: true })}
    ]}]);
    return;
  }
  openTrainMenu(['magic','body'], '这里不适合修行。去花园、练武场或训练场吧。', '要练什么？');
}

function triggerSickPlot(){
  S.sickUntil = (S.dayCount || 0) + 365; // one year
  S.mst = Math.max(3, (S.mst||5) - 1);
  S.st = Math.min(S.st, S.mst);
  return afterRaisingAnimation(playRaisingAnimation('control', 'large'), ()=>playStaminaActionLines([
    {text:'你强行继续修行，魔力逆流，身体出现异常。'},
    {text:'一年内体力上限减少1点。', do:()=>{ S.st = Math.min(S.st, S.mst); }},
    {text:'这一年里，还是得多加休养才行。'}
  ]));
}

function doStudy(){
  if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.openRaisingActionSheet === 'function'){
    window.RaisingHub.openRaisingActionSheet('study');
    return;
  }
  openTrainMenu(['mind'], '这里没有可看的书。去图书室或图书馆吧。', '要怎么研读？');
}

function doRest(){
  if(isRaisingAnimationPending()) return;
  if(S.st <= 0){ onStaminaExhausted(); return; }
  if(S.restThisSeason >= 1){
    toast('本季度已经休息过一次了，下个季度可再次休整');
    sfx('bad');
    return;
  }
  const scene = raisingRestScene();
  S.restThisSeason = 1;
  S.lastAction = 'rest';
  const quietBonusSt = hasSkill('quiet_mind') ? 1 : 0;
  const hasLullaby = hasSkill('lullaby');
  const stRecover = Math.floor(S.mst / 3) + quietBonusSt;
  const leisureGain = hasLullaby ? 10 : 4;
  const restTags = [];
  if(quietBonusSt) restTags.push({ tone: 'bonus', label: '静心 · 体力 +1' });
  if(hasLullaby) restTags.push({ tone: 'bonus', label: '摇篮曲 · 魔力与心境增益' });
  const lines = [
    {
      text: scene ? '躺到床上，拉紧薄被闭上了眼睛。片刻小憩过后，疲意悄然退去。' : '找了个安静角落靠坐下来，闭目养神片刻，气息重新平稳了下来。',
      do:()=>{
        const bonus = hasSkill('quiet_mind') ? 10 : 0;
        const lullabyMp = hasLullaby ? Math.max(1, Math.round((S.mmp || 0) * 0.1)) : 0;
        S.hp = S.mhp;
        S.mp = clamp(S.mp + Math.floor(S.mmp * 0.5) + bonus + lullabyMp, 0, S.mmp);
        S.st = clamp(S.st + stRecover, 0, S.mst);
        if(hasLullaby){
          S.leisure = clamp((S.leisure == null ? 75 : S.leisure) + 10, 0, 100);
          S.mood = clamp((S.mood == null ? 75 : S.mood) + 6, 0, 100);
        } else {
          S.leisure = clamp((S.leisure == null ? 75 : S.leisure) + 4, 0, 100);
          S.mood = S.leisure;
        }
        sfx('ok');
        updateHUD();
        if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.showRaisingResultToast === 'function'){
          try {
            window.RaisingHub.showRaisingResultToast({
              title: '片刻休整',
              icon: 'cup',
              stDelta: stRecover,
              metrics: [
                { label: '生命', value: '回满', tone: 'pos' },
                { label: '魔力', value: hasLullaby ? '+60%' : '+50%', tone: 'pos' },
                { label: '悠闲', value: `+${leisureGain}`, tone: 'pos' }
              ],
              tags: restTags
            });
          } catch(e){}
        }
        // dream duel opportunity
        maybeDreamDuel();
        save();
      },
      freeRoam:true
    }
  ];
  return afterRaisingAnimation(playRaisingAnimation('rest', undefined, undefined, {scene}), ()=>playLines(lines));
}

function doNextTime(){
  return afterRaisingAnimation(advanceSeason(1), ()=>{
    if(checkStoryGates()) return;
    playLines([{text:`时间来到 ${dateStr()}。`, freeRoam:true}]);
  });
}

function maybeDreamDuel(){
  if(!hasSkill('virtual_duel')) return;
  const candidates = Object.keys(S.know).filter(id=> (S.know[id]||0)>=90 && !S.duelWins.includes(id+'_cur'));
  if(!candidates.length) return;
  // auto prompt
  flag('dream_duel_ready', candidates[0]);
}

// ========== EGGS ==========
function tryLocEgg(locId){
  if(S.eggs.includes(locId)) return false;
  const eggs = {
    garden:()=>{
      if(S.ageY<1) return;
      S.eggs.push('garden'); ach('egg_garden');
      playLines([
        {text:'花坛角落有什么在闪光。'},
        {text:'一枚小小的冰蓝色石子。握在手心微微发凉。', item:{id:'ice_pebble', name:'冰蓝石子', icon:'gem', desc:'花园里捡到的。会微微发凉。'}, freeRoam:true}
      ]);
    },
    study:()=>{
      if(S.ageY<4) return;
      S.eggs.push('study');
      playLines([
        {text:'书架最上层夹着一封旧信。发件人……春日悠？'},
        {text:'内容是关于「赋亲和可变性」的讨论。夹页里还有另一个人的笔迹——更娟秀。像是女性。', flag:'clue_kasuga', freeRoam:true}
      ]);
    },
    cellar:()=>{
      if(S.ageY<6 || !flag('explored_cellar')) { flag('explored_cellar',1); }
      S.eggs.push('cellar'); ach('egg_cellar');
      playLines([
        {text:'最深处的桶架后面，刻着一行小字。'},
        {text:'「谈比打好。——初代」', freeRoam:true}
      ]);
    },
    chapel:()=>{
      S.eggs.push('chapel');
      playLines([
        {text:'礼拜堂的彩窗在下午会投下一小块蓝光。刚好落在第二排座位。'},
        {text:'母亲说，那是她小时候最喜欢坐的位置。', love:'sophia', loveD:1, freeRoam:true}
      ]);
    },
    balcony:()=>{
      S.eggs.push('balcony');
      playLines([
        {text:'露台栏杆下压着一张折起来的纸——姐姐的字：'},
        {text:'「贝阿特丽丝大人的秘密基地！禁止妹妹发现！——写完发现没法禁止，算了。」', love:'beatrice', loveD:1, freeRoam:true}
      ]);
    },
    kitchen:()=>{
      S.eggs.push('kitchen');
      playLines([
        {text:'厨师偷偷塞给我一块还热乎的小饼干。'},
        {text:'「二小姐别告诉夫人，饭前吃点心要挨骂的。」', item:{id:'cookie', name:'热饼干', icon:'cookie', desc:'饭前偷吃专用。'}, freeRoam:true}
      ]);
    },
    secret:()=>{
      if(S.phase!=='finale' && !flag('can_secret')) {
        playLines([{text:'墙砖有些松。但现在还不是动它的时候。', freeRoam:true}]); return;
      }
      S.eggs.push('secret');
      playLines([{text:'密道的入口。石阶向下，通向未知。', freeRoam:true}]);
    },
    clocktower:()=>{
      S.eggs.push('clocktower'); ach('egg_clock'); doneTask('clock_tower');
      playLines([
        {text:'钟塔顶层。风从四面灌进来，视野里整座学院一览无余——尖塔、花坊、训练场，都安静地铺在脚下。我第一次登顶，掏出本子记了记景观。'},
        {text:'角落的长椅下蜷着一只橘猫。诺艾儿正蹲在几步外，往地上放了点吃的。'},
        {ch:'noelle',speaker:'诺艾儿',text:'……它不亲人。但喂熟了就会来。'},
        {text:'橘猫犹豫了一下，慢悠悠地凑过去吃了。', love:'noelle', loveD:1, freeRoam:true}
      ]);
    },
    flowerhouse:()=>{
      // 艾诺离开（冰融之际·上 13年秋）后，花坊初到事件不再触发
      if(flag('ch_ice_melt_1')) return;
      S.eggs.push('flowerhouse');
      if(SCENES.ev_aino_flowerhouse_first && !flag('ev_done_aino_flowerhouse_first')){
        runScene('ev_aino_flowerhouse_first');
        return;
      }
      playLines([
        {ch:'aino',speaker:'艾诺',text:'……它叫伊诺。冬天的孩子。'},
        {text:'北极铃兰在冰雾里微微颤动。', love:'aino', loveD:1, know:'aino', knowD:8, freeRoam:true}
      ]);
    },
    memorial:()=>{
      S.eggs.push('memorial');
      playLines([
        {text:'旧木牌上补刻的字：——mond。'},
        {ch:'charlotte',speaker:'夏洛特',text:'……看什么看，维斯特利亚。这片林子本来就能随便走，用不着你多管闲事。'},
        {text:'她耳根微红，顺手把木牌转了个角度。', know:'charlotte', knowD:10, love:'charlotte', loveD:1, freeRoam:true}
      ]);
    },
    market:()=>{
      if(flag('met_huke')) return;
      const noelleLove = S.love.noelle || 0;
      if(noelleLove < 2){ 
        playLines([{text:'（需要诺艾儿好感度达到2以上才能触发材料市场剧情）', freeRoam:true}]);
        return;
      }
      S.eggs.push('market');
      doneTask('market_walk');
      runScene('s_huke');
    },
  };
  if(!eggs[locId]) return false;
  const before = S.eggs.length;
  const beforeScene = currentScene;
  eggs[locId]();
  // if egg fired scene or added egg id, it handled UI
  if(S.eggs.length > before || currentScene !== beforeScene || typing || lineCB || awaitingChoice) return true;
  return false;
}

// ========== BRAVE GIFT ==========
function pickSigilSVG(id, isStar, idx){
  if(id === 'ice_palace'){
    return `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.45"><polygon points="24,4 39,14 39,34 24,44 9,34 9,14"/><polygon points="24,10 33,24 24,38 15,24" stroke-width="1.15" fill="currentColor" fill-opacity="0.14"/><circle cx="24" cy="24" r="2.8" fill="currentColor"/><line x1="24" y1="4" x2="24" y2="10"/><line x1="24" y1="38" x2="24" y2="44"/><line x1="9" y1="24" x2="15" y2="24"/><line x1="33" y1="24" x2="39" y2="24"/></svg>`;
  }
  if(id === 'mana_cycle'){
    return `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="24" cy="24" r="17" stroke-dasharray="5 3"/><circle cx="24" cy="24" r="11"/><path d="M24 7 L28 13 L20 13 Z" fill="currentColor"/><path d="M24 41 L20 35 L28 35 Z" fill="currentColor"/><circle cx="24" cy="24" r="3" fill="currentColor"/></svg>`;
  }
  if(id === 'virtual_duel'){
    return `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="24" cy="24" r="16"/><line x1="12" y1="36" x2="36" y2="12"/><line x1="12" y1="12" x2="36" y2="36"/><polygon points="24,8 27,24 24,40 21,24" fill="currentColor" opacity="0.28"/></svg>`;
  }
  if(isStar){
    return `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.4"><polygon points="24,5 28.5,19.5 43,24 28.5,28.5 24,43 19.5,28.5 5,24 19.5,19.5" fill="currentColor" fill-opacity="0.14"/><circle cx="24" cy="24" r="7"/></svg>`;
  }
  const variants = [
    `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.35"><polygon points="24,7 39,24 24,41 9,24"/><polygon points="24,14 32,24 24,34 16,24" opacity="0.72"/><circle cx="24" cy="24" r="2.2" fill="currentColor"/></svg>`,
    `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.35"><polygon points="24,6 38,14 38,34 24,42 10,34 10,14"/><line x1="24" y1="6" x2="24" y2="42" opacity="0.5"/><line x1="10" y1="14" x2="38" y2="34" opacity="0.5"/><line x1="38" y1="14" x2="10" y2="34" opacity="0.5"/><circle cx="24" cy="24" r="3" fill="currentColor"/></svg>`,
    `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.35"><circle cx="24" cy="24" r="16" stroke-dasharray="4 3"/><polygon points="24,9 36,33 12,33"/><circle cx="24" cy="25" r="3" fill="currentColor"/></svg>`,
    `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.35"><rect x="12" y="12" width="24" height="24" transform="rotate(45 24 24)"/><rect x="13" y="13" width="22" height="22" opacity="0.6"/><circle cx="24" cy="24" r="3" fill="currentColor"/></svg>`,
    `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.35"><circle cx="24" cy="24" r="15"/><path d="M12 24h24M24 12v24" opacity="0.55"/><polygon points="24,13 29,24 24,35 19,24" fill="currentColor" fill-opacity="0.2"/></svg>`,
    `<svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.35"><polygon points="24,6 31,18 42,24 31,30 24,42 17,30 6,24 17,18"/><circle cx="24" cy="24" r="4.5"/></svg>`,
  ];
  return variants[(Number(idx) || 0) % variants.length];
}
let _pickPrevBg = null;
function restoreBgAfterPick(){
  const bgEl = $('bg');
  const curCls = (bgEl && bgEl.getAttribute('data-cls')) || '';
  if(_pickPrevBg === null && curCls !== 'bg-pick') return;
  const saved = _pickPrevBg;
  _pickPrevBg = null;
  const targetBg = (LOCS[S.loc] && LOCS[S.loc].bg) || saved || (S.bg && S.bg !== 'bg-pick' ? S.bg : null) || 'bg-img-hallway bg-hall';
  setBG(targetBg);
}
function dismissPickScreen(){
  const oldBar = $('pick-confirm-bar');
  if(oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
  pendingPicks = null;
  show('pick-screen', 0);
  restoreBgAfterPick();
  bgmRestoreScene();
  sfx('modal_close');
  const ap = afterPick; afterPick = null;
  if(ap && ap.rest && ap.rest.length){
    playLines(ap.rest, ap.done, { baseIdx:ap.baseIdx || 0, trackSceneIdx:!!ap.trackSceneIdx, route:ap.route });
  } else if(ap && typeof ap.done === 'function'){
    ap.done();
  } else if(!S.freeRoam && !typing && !lineCB && !awaitingChoice){
    enterFreeRoam({ deferGreeting: true });
  }
}
function triggerBraveGift(tier){
  if(S.picksDone.includes(tier)) return;
  clearRoamDialogForTransition();
  S.tier = Math.max(S.tier, tier);
  pendingPicks = tier;
  // build 7 cards: for tier 0 guarantee virtual_duel as star; tier1 ice_palace; tier2 mana_cycle
  const pool = Object.values(ALL_PICKS).filter(p=>p.tier===tier || (tier>2 && p.tier===2));
  let picks = pool.slice(0,7);
  while(picks.length<7){
    picks.push({id:'filler_'+picks.length, name:'寻常之技·'+picks.length, tier, tag:'普通', desc:'一项平平无奇的强化。', filler:true});
  }
  // sort star first
  const star = tier===0?'virtual_duel':tier===1?'ice_palace':tier===2?'mana_cycle':null;
  if(star){ picks = picks.filter(p=>p.id!==star); const s=ALL_PICKS[star]; if(s) picks.unshift(s); }
  picks = picks.slice(0,7);
  const bgEl = $('bg');
  const curBgCls = (bgEl && bgEl.getAttribute('data-cls')) || '';
  if(curBgCls === 'bg-pick'){
    const prevBg = (S.bg && S.bg !== 'bg-pick') ? S.bg : ((LOCS[S.loc] && LOCS[S.loc].bg) || 'bg-img-hallway bg-hall');
    _pickPrevBg = prevBg;
  }
  // #pick-screen owns its own full-viewport crystal ceremony backdrop; keep #bg intact to avoid stage background leaks
  bgmPlayType('sacred', {force:true});
  show('pick-screen',1); show('game-screen',1);
  const g=$('pick-grid'); g.innerHTML='';
  const wrap = $('pick-screen') ? $('pick-screen').querySelector('.pick-wrap') : null;
  const oldBar = $('pick-confirm-bar');
  if(oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
  const isTouchPick = !!(typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(hover: none), (pointer: coarse)').matches
    && !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')));
  let selectedPick = null;
  let confirmBtn = null;
  if(isTouchPick && wrap){
    const bar = document.createElement('div');
    bar.id = 'pick-confirm-bar';
    bar.className = 'pick-confirm-bar';
    bar.innerHTML = `<button type="button" id="pick-confirm-btn" class="tbtn tbtn-editorial tbtn-lead pick-confirm-btn" disabled>请先点选一项技能</button>`;
    wrap.appendChild(bar);
    confirmBtn = bar.querySelector('#pick-confirm-btn');
    if(confirmBtn){
      confirmBtn.onclick = ()=>{
        if(selectedPick) selectPick(selectedPick, tier);
      };
    }
  }
  const romans = ['I','II','III','IV','V','VI','VII'];
  picks.forEach((p, idx)=>{
    const isStar = !!(star && p.id === star);
    const d=document.createElement('div');
    d.className='pick-card' + (isStar ? ' pick-star' : '');
    d.innerHTML=`
      <div class="pick-roman">${romans[idx] || (idx+1)}</div>
      ${isStar ? '<span class="pick-star-seal" data-indie-tip="天命星印">✦ 启示</span>' : ''}
      <div class="pick-sigil" aria-hidden="true">${pickSigilSVG(p.id, isStar, idx)}</div>
      <div class="tag">${p.tag||'赋技能'}</div>
      <h3>${p.name}</h3>
      <p>${p.desc}</p>
      <div class="pick-foot">${isTouchPick ? '点选预览' : '✦ 铭刻此赐'}</div>
    `;
    d.onclick=()=>{
      if(isTouchPick){
        g.querySelectorAll('.pick-card.is-selected').forEach(c=>c.classList.remove('is-selected'));
        d.classList.add('is-selected');
        selectedPick = p;
        if(confirmBtn){
          confirmBtn.disabled = false;
          confirmBtn.textContent = `确认铭刻「${p.name}」`;
        }
        sfx('click');
        return;
      }
      selectPick(p, tier);
    };
    g.appendChild(d);
  });
  sfx('magic');
  updateHUD();
}
function selectPick(p, tier){
  if(!S.picksDone.includes(tier)) S.picksDone.push(tier);
  S.tier = Math.max(S.tier, tier);
  if(!p.filler){
    addSkill(p.id);
    if(p.id==='virtual_duel') ach('virtual_first');
    if(p.id==='ice_palace') ach('ice_palace_on');
  }
  const oldBar = $('pick-confirm-bar');
  if(oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
  pendingPicks = null;
  show('pick-screen', 0);
  restoreBgAfterPick();
  bgmRestoreScene(); // 选卡结束恢复场景 bgm
  sfx('level');
  updateHUD(); save();
  const ap = afterPick; afterPick = null;
  if(ap && ap.rest && ap.rest.length){
    // 剧情场景中的选卡：弹出习得面板，然后接着往下演
    sysPopup('✧ 勇者之赐 ✧', `你选择了：<b>${p.name}</b>（${p.tag||'赋技能'}）<br><br>技能已习得！<br><span style="color:#526078">${p.desc||''}</span>`);
    playLines(ap.rest, ap.done, { baseIdx:ap.baseIdx || 0, trackSceneIdx:!!ap.trackSceneIdx, route:ap.route });
    return;
  }
  playLines([
    {text:`时间恢复流动。\n你获得了「${p.name}」。\n${p.desc}`},
    {text:'（可以继续行动了。）', freeRoam:true}
  ]);
}

// ========== BATTLE (simple) ==========
// ========== BATTLE (回合制策略战斗) ==========
// —— 元素克制环：火克冰、冰克风、风克土、土克水、水克火；光↔暗互相克制 ——
const ELEM_CHART = { fire:'ice', ice:'wind', wind:'earth', earth:'water', water:'fire', light:'dark', dark:'light' };
const ELEM_NAME = { fire:'火', ice:'冰', wind:'风', earth:'土', water:'水', light:'光', dark:'暗', phys:'物理' };
function elemMult(atkElem, defElem){
  if(!atkElem || atkElem==='phys' || !defElem || defElem==='phys') return 1;
  if(ELEM_CHART[atkElem]===defElem) return 1.5;   // 克制
  if(ELEM_CHART[defElem]===atkElem) return 0.75;  // 被克
  return 1;
}

// —— 主动战斗技能库（玩家通过课程/勇者之赐/决斗/剧情获得并装配）——
// power 为攻击系数（×魔攻/物攻）；ap 行动点；mp 魔力；effect 为状态效果
const COMBAT_SKILLS = {
  attack:{name:'攻击', elem:'phys', ap:1, mp:0, power:1.0, atkKind:'atk', desc:'朴实无华的一击。'},
  water_ball:{name:'水球术', elem:'water', ap:1, mp:4, power:1.25, atkKind:'matk', desc:'凝聚水球攻击。对火系克制。'},
  ice_crystal:{name:'冰晶术', elem:'ice', ap:1, mp:6, power:1.7, atkKind:'matk', effect:{freeze:30}, desc:'凝冰攻击，概率冰冻。'},
  silk_thread:{name:'千缕银丝', elem:'ice', ap:1, mp:5, power:1.1, atkKind:'matk', effect:{bind:40}, desc:'冰丝束缚，概率行动不能。'},
  water_veil:{name:'水之帷幕', elem:'water', ap:1, mp:6, power:0, atkKind:'matk', effect:{shield:12}, desc:'凝结水膜，获得护盾。'},
  frost_armor:{name:'霜铠', elem:'ice', ap:1, mp:6, power:0, atkKind:'matk', effect:{atkUp:0, defUp:3}, desc:'体表凝霜，提升防御。'},
  domain_frost:{name:'霜域', elem:'ice', ap:2, mp:12, power:1.0, atkKind:'matk', effect:{freeze:50}, desc:'展开低温领域，群体冰冻。'},
  zero_field:{name:'绝对零度', elem:'ice', ap:2, mp:20, power:2.6, atkKind:'matk', effect:{selfDmg:0.1}, desc:'极致降温，重创并可能自伤。'},
  soft_cut:{name:'送刀', elem:'phys', ap:1, mp:3, power:1.3, atkKind:'atk', effect:{atkUp:1}, desc:'低耗刀势，附带魔力。'},
  wind_afterimage:{name:'风行残像', elem:'wind', ap:1, mp:5, power:1.2, atkKind:'atk', effect:{evade:1}, desc:'借风位移，闪避提升。'},
  mana_cycle:{name:'魔战循环', elem:'water', ap:1, mp:8, power:0.9, atkKind:'matk', effect:{manaGain:10}, desc:'攻击并汲取魔力。'},
  instant_ice:{name:'隔空凝冰', elem:'ice', ap:1, mp:7, power:1.85, atkKind:'matk', effect:{freeze:45}, desc:'跳过手部节点直接凝冰截击，高概率冰冻。'},
};
// 玩家可用主动技（依已学技能推导）
function playerCombatSkills(){
  const ids = ['attack'];
  const learn = (cid, sid)=>{ if(hasSkill(cid) || (S.skillsLearned||[]).includes(cid)) if(COMBAT_SKILLS[sid] && !ids.includes(sid)) ids.push(sid); };
  learn('water_ball','water_ball');
  learn('ice_crystal','ice_crystal');
  learn('silk_thread','silk_thread');
  learn('water_veil','water_veil');
  learn('water_veil_s','water_veil');
  learn('frost_armor','frost_armor');
  learn('domain_frost','domain_frost');
  learn('zero_field','zero_field');
  learn('soft_cut','soft_cut');
  learn('wind_afterimage','wind_afterimage');
  learn('mana_cycle','mana_cycle');
  learn('instant_ice','instant_ice');
  // 水/冰基础亲和始终可用
  if(S.affinity && S.affinity.includes('water') && !ids.includes('water_ball')) ids.push('water_ball');
  if(S.affinity && S.affinity.includes('ice') && !ids.includes('ice_crystal')) ids.push('ice_crystal');
  return ids.map(id=>COMBAT_SKILLS[id]).filter(Boolean);
}

// —— 玩家战斗属性（接入养成四维）——
function playerAtk(){ return S.atk + (S.stats?.body||5)*0.2; }           // 体能→物攻
function playerMatk(){ return S.mag + (S.stats?.mana||10)*0.3; }         // 魔力适性→魔攻
function playerDef(){ return S.pdef + (S.stats?.charm||8)*0.12; }        // 气质→物防
function playerMdef(){ return S.mdef + (S.stats?.mind||15)*0.12; }       // 心智→魔防
function playerCrit(){ return Math.min(0.5, (S.stats?.mind||15)*0.003); }// 心智→暴击率
function playerSpeed(){ return 1 + (S.stats?.body||5)*0.005; }

// —— 敌人模板库 ——
const ENEMY_TEMPLATES = {
  wolf:{name:'灰狼', emoji:'🐺', elem:'wind', hp:30, atk:5, def:1, mdef:1, exp:18, money:40, weak:'ice', desc:'北林常见的灰狼。'},
  ice_wolf:{name:'冰牙狼', emoji:'🐺', elem:'ice', hp:55, atk:8, def:2, mdef:4, exp:40, money:80, weak:'fire', desc:'吐息带寒气的狼。'},
  boar:{name:'铁甲野猪', emoji:'🐗', elem:'earth', hp:75, atk:7, def:8, mdef:2, exp:45, money:100, weak:'ice', desc:'皮糙肉厚的野猪。'},
  slime_fire:{name:'火焰史莱姆', emoji:'🟠', elem:'fire', hp:40, atk:9, def:2, mdef:3, exp:35, money:70, weak:'water', desc:'燃烧的史莱姆。'},
  golem:{name:'岩傀儡', emoji:'🗿', elem:'earth', hp:110, atk:10, def:10, mdef:4, exp:70, money:150, weak:'ice', desc:'石质的魔像。'},
  wolf_king:{name:'雪狼王', emoji:'🐺', elem:'ice', hp:160, atk:14, def:6, mdef:8, exp:150, money:400, weak:'fire', desc:'北林之主。', boss:true},
  shadow_jackal:{name:'霜脊影豺', emoji:'🐺', elem:'wind', hp:110, atk:11, def:4, mdef:5, exp:85, money:180, weak:'ice', desc:'潜伏在北林东北山谷暗影中的凶悍魔物。'},
  frost_lizard:{name:'裂岩冰蜥', emoji:'🦎', elem:'ice', hp:135, atk:13, def:7, mdef:6, exp:120, money:250, weak:'phys', desc:'身披厚重灰蓝冰甲、冲撞力惊人的赫兰冻土巨兽。', boss:true},
};
// 由敌人 id/配置生成战斗实例
function spawnEnemy(cfg){
  const t = ENEMY_TEMPLATES[cfg.tpl] || cfg;
  const lv = S.lv || 1;
  const scale = cfg.scale || 1;
  return {
    name: t.name, emoji: t.emoji, elem: t.elem,
    hp: Math.round((t.hp + lv*1.5) * scale), mhp: Math.round((t.hp + lv*1.5) * scale),
    atk: Math.round((t.atk + lv*0.4) * scale), def: t.def, mdef: t.mdef,
    weak: t.weak, exp: t.exp, money: t.money ?? WalletEconomy.legacy(t.gold || 0), boss: !!t.boss,
    status:{}, shield:0,
  };
}
function startBattle(cfg, done){
  closeHudMoreDrawer();
  clearRoamDialogForTransition();
  B = { enemy: spawnEnemy(cfg), cfg:cfg||{}, done, ap:2, apMax:2, turn:0, log:[], over:false };
  setBG('bg-battle'); bgmPlayType('battle', {force:true}); show('battle-screen',1);
  renderBattle();
}
// 战斗/决斗结束：若仍在场景内则恢复场景 bgm
function bgmEndBattle(){
  show('battle-screen',0);
  bgmRestoreScene();
}
function battleLog(msg){
  if(!B) return;
  B.log.push(msg);
  const el=$('b-log'); if(el){ el.innerHTML = B.log.join('<br>'); el.scrollTop=el.scrollHeight; }
}
// 计算伤害：攻击/魔攻 × 系数 × 元素 × 随机 ± 10%，减对方防御
function calcDamage(sk, atkVal, defVal){
  const base = atkVal * (sk.power||1);
  const raw = base * (0.9 + Math.random()*0.2);
  const mult = elemMult(sk.elem, B.enemy.elem);
  let dmg = raw * mult - defVal * 0.5;
  return { dmg: Math.max(1, Math.floor(dmg)), mult };
}
function applyStatus(target, key, turns){
  target.status = target.status || {};
  target.status[key] = (target.status[key]||0) + turns;
}
function tickStatuses(target){
  // 每回合结束递减状态，并结算持续伤害
  target.status = target.status || {};
  let msg='';
  if(target.status.burn){ const d=Math.max(1,Math.floor(target.mhp*0.06)); target.hp-=d; msg+=`灼烧 ${d} `; target.status.burn--; if(target.status.burn<=0) delete target.status.burn; }
  if(target.status.freeze){ target.status.freeze--; if(target.status.freeze<=0) delete target.status.freeze; }
  if(target.status.bind){ target.status.bind--; if(target.status.bind<=0) delete target.status.bind; }
  if(target.status.defUp){ target.status.defUp--; if(target.status.defUp<=0) delete target.status.defUp; }
  if(target.status.atkUp){ target.status.atkUp--; if(target.status.atkUp<=0) delete target.status.atkUp; }
  if(target.status.evade){ target.status.evade--; if(target.status.evade<=0) delete target.status.evade; }
  if(target.hp<=0) target.hp=0;
  return msg;
}
function renderBattle(){
  if(!B) return;
  const e=B.enemy;
  $('b-emoji').textContent=e.emoji;
  $('b-ename').textContent=`${e.name}${e.boss?'（强敌）':''}（${ELEM_NAME[e.elem]||''}）`;
  $('b-ehp').style.width=(Math.max(0,e.hp)/e.mhp*100)+'%';
  $('b-ehp-num').textContent=`${Math.max(0,e.hp)}/${e.mhp}`;
  // 玩家行动
  const acts=$('b-actions'); acts.innerHTML='';
  const sbar = document.createElement('div');
  sbar.className='b-status';
  sbar.innerHTML=`行动点 <b style="color:var(--gold)">${'◆'.repeat(B.ap)}${'◇'.repeat(B.apMax-B.ap)}</b>　HP ${S.hp}/${S.mhp}　MP ${S.mp}/${S.mmp}${B.turn>0?'　回合 '+B.turn:''}`;
  acts.appendChild(sbar);
  const skills = playerCombatSkills();
  skills.forEach(sk=>{
    const b=document.createElement('button'); b.className='choice';
    const apTxt = sk.ap>1?` [AP${sk.ap}]`:'';
    const mpTxt = sk.mp>0?` [MP${sk.mp}]`:'';
    const critTxt = sk.elem&&sk.elem!=='phys'?`（${ELEM_NAME[sk.elem]}）`:'';
    b.textContent=`${sk.name}${critTxt}${apTxt}${mpTxt}`;
    b.disabled = B.ap < sk.ap || (sk.mp>0 && S.mp < sk.mp) || B.over;
    if(sk.desc) b.setAttribute('data-indie-tip', sk.desc);
    else b.removeAttribute('data-indie-tip');
    b.onclick=()=>playerAct(sk);
    acts.appendChild(b);
  });
  const pass=document.createElement('button'); pass.className='choice'; pass.textContent='结束回合（攒1AP）';
  pass.disabled=B.over; pass.onclick=()=>endPlayerTurn(true);
  acts.appendChild(pass);
  const run=document.createElement('button'); run.className='choice'; run.textContent='逃跑';
  run.onclick=()=>{ if(B.over) return; bgmEndBattle(); battleLog('你逃跑了。'); toast('逃跑成功'); const d=B.done; B=null; if(d) d(); else if(S.freeRoam) enterFreeRoam({ deferGreeting: true }); };
  acts.appendChild(run);
}
function playerAct(sk){
  if(!B || B.over) return;
  if(B.ap < sk.ap){ battleLog('行动点不足。'); return; }
  if(sk.mp>0 && S.mp < sk.mp){ battleLog('魔力值不足。'); sfx('bad'); return; }
  B.ap -= sk.ap; if(sk.mp) S.mp -= sk.mp;
  const e=B.enemy;
  // 命中（考虑风行残像闪避）
  const atkVal = sk.atkKind==='matk' ? playerMatk() : playerAtk();
  if(sk.power>0){
    const {dmg, mult} = calcDamage(sk, atkVal, e.def);
    let final = dmg;
    if(Math.random()<playerCrit()) final = Math.floor(final*1.5);
    e.hp -= final;
    let s=`你的${sk.name}对${e.name}造成 ${final} 伤害`;
    if(mult>1) s+='（克制！）'; if(mult<1) s+='（抵抗…）';
    battleLog(s);
    sfx('magic');
    // 状态效果
    if(sk.effect && sk.effect.freeze){ if(Math.random()*100 < sk.effect.freeze) applyStatus(e,'freeze',1); }
    if(sk.effect && sk.effect.bind){ if(Math.random()*100 < sk.effect.bind) applyStatus(e,'bind',1); }
    if(sk.effect && sk.effect.defUp){ applyStatus(B?'playerB':null,'defUp',sk.effect.defUp); }
    if(sk.effect && sk.effect.atkUp){ applyStatus(null,'atkUp',sk.effect.atkUp); }
    if(sk.effect && sk.effect.selfDmg){ const self=Math.max(1,Math.floor(S.hp*sk.effect.selfDmg)); S.hp-=self; battleLog(`绝对零度反噬自身 ${self} 伤害`); }
  } else {
    // 非伤害（护盾/buff）
    if(sk.effect && sk.effect.shield){ e.shield = (e.shield||0)+sk.effect.shield; battleLog(`水之帷幕：${e.name}获得护盾 ${sk.effect.shield}`); }
    if(sk.effect && sk.effect.atkUp){ applyStatus(e,'atkUp',sk.effect.atkUp); battleLog(`${e.name} 攻击提升`); }
    if(sk.effect && sk.effect.manaGain){ const g=Math.min(S.mmp, S.mp+sk.effect.manaGain); battleLog(`魔战循环汲取魔力 +${g-S.mp}`); S.mp=g; }
    if(sk.effect && sk.effect.freeze && sk.effect.power===0){ /* domain buff handled above */ }
  }
  // 护盾吸收
  if(e.shield>0 && e.hp<0){ const over=-e.hp; e.shield-=over; if(e.shield<0){e.hp=e.shield; e.shield=0;} else e.hp=0; }
  updateHUD();
  if(e.hp<=0){ winBattle(); return; }
  if(B.ap<=0) endPlayerTurn(false);
  else renderBattle();
}
function endPlayerTurn(bank){
  if(!B||B.over) return;
  B.turn++;
  if(bank) B.ap = Math.min(B.apMax+1, B.ap+1); // 攒AP
  else B.ap = B.apMax;
  enemyTurn();
}
function enemyTurn(){
  const e=B.enemy;
  // 状态结算
  if(e.status.freeze){ battleLog(`${e.name} 被冰冻，无法行动！`); tickStatuses(e); if(e.hp<=0){winBattle();return;} endRound(); return; }
  if(e.status.bind){ battleLog(`${e.name} 被束缚，无法行动！`); tickStatuses(e); if(e.hp<=0){winBattle();return;} endRound(); return; }
  const burnMsg=tickStatuses(e); if(burnMsg) battleLog(`${e.name} ${burnMsg.trim()}`); if(e.hp<=0){winBattle();return;}
  // 敌人攻击
  const atkMul = e.status.atkUp?1.3:1;
  const base = e.atk * atkMul;
  const raw = base * (0.85+Math.random()*0.3);
  const defVal = playerDef();
  let dmg = Math.max(1, Math.floor(raw - defVal*0.5));
  // 玩家闪避
  if(e.status && false){} 
  S.hp = clamp(S.hp-dmg,0,S.mhp);
  battleLog(`${e.name} 攻击，造成 ${dmg} 伤害！`);
  sfx('bad');
  updateHUD();
  if(S.hp<=0){ defeat(); return; }
  endRound();
}
function endRound(){
  if(!B||B.over) return;
  B.ap = B.apMax;
  renderBattle();
}
function winBattle(){
  if(!B||B.over) return;
  B.over=true;
  const money = B.enemy.money || 0;
  battleLog(`击败了 ${B.enemy.name}！经验+${B.enemy.exp} 报酬+${WalletEconomy.format(money)}`);
  addExp(B.enemy.exp); WalletEconomy.earn(money, 'battle_reward'); updateHUD(); sfx('level');
  const done=B.done, enemy=B.enemy;
  setTimeout(()=>{ bgmEndBattle(); B=null; if(done) done(); else if(S.freeRoam) enterFreeRoam({ deferGreeting: true }); }, 800);
}
function defeat(){
  if(!B||B.over) return;
  B.over=true; S.deaths++; S.hp=1;
  battleLog('……意识模糊。被人救了回来。');
  setTimeout(()=>{ bgmEndBattle(); B=null; S.loc=S.lastSafe; enterFreeRoam({ deferGreeting: true }); toast('重伤撤回'); }, 800);
}

// ========== VIRTUAL DUEL ==========
function openDuelMenu(){
  if(!hasSkill('virtual_duel')){ toast('尚未掌握虚拟决斗'); return; }
  const ready = Object.keys(S.know).filter(id=>(S.know[id]||0)>=90);
  if(!ready.length){ toast('没有了解度≥90%的可挑战对象'); return; }
  const choices = ready.map(id=>({
    text:`挑战 ${CHARS[id]?.short||id}（了解度 ${S.know[id]}%）`,
    do:()=>runDuel(id)
  }));
  choices.push({text:'取消', do:()=>enterFreeRoam({ deferGreeting: true })});
  playLines([{text:'要挑战谁？', choices}]);
}
function runDuel(id){
  if(!$('duel-screen')){
    if(typeof CombatEngine !== 'undefined' && typeof CombatEngine.openArenaHub === 'function'){
      CombatEngine.openArenaHub({ fromTitle: false });
      return;
    }
    toast('请通过「战术演武」大厅进入虚拟决斗');
    enterFreeRoam({ deferGreeting: true });
    return;
  }
  const n=S.know[id]||90;
  const ch=CHARS[id]||{name:id};
  // 对手技能：依据角色属性拟一个
  const oppSkills = ['attack','water_ball','ice_crystal'].filter(s=>COMBAT_SKILLS[s]);
  B = {
    enemy: { name: ch.name, emoji:'⚔️', elem:'water', hp:Math.round(60+n*0.6), mhp:Math.round(60+n*0.6), atk:Math.round(6+n*0.12), def:Math.round(3+n*0.05), mdef:3, weak:'fire', exp:30, money:0, boss:false, status:{}, shield:0, duel:true },
    cfg:{}, done:()=>{}, ap:2, apMax:2, turn:0, log:[], over:false, duelId:id
  };
  show('duel-screen',1); setBG('bg-duel'); bgmPlayType('duel', {force:true, key:'duel1'});
  if($('duel-info')) $('duel-info').innerHTML=`对手：${ch.name}<br>了解度 ${n}% · 难度 ${n>=95?'★★★':n>=93?'★★':'★'}`;
  battleLog('决斗开始！');
  renderBattle();
}
function winDuel(id){
  if(!B) return;
  const key=id+'_cur';
  if(!S.duelWins.includes(key)) S.duelWins.push(key);
  const rew = DUEL_REWARDS[id+'_11']||DUEL_REWARDS[id+'_9']||DUEL_REWARDS[id+'_14']||DUEL_REWARDS[id+'_cur']||{id:'duel_'+id,name:'战斗经验',desc:'实战感觉提升。'};
  if(rew.id && !hasSkill(rew.id)) addSkill(rew.id);
  ach('virtual_first');
  battleLog(`胜利！获得：${rew.name}`);
  const duelActs = $('duel-actions');
  if(duelActs){
    duelActs.innerHTML = '<button type="button" class="choice" data-duel-confirm="1">确认</button>';
    const confirmBtn = duelActs.querySelector('[data-duel-confirm="1"]');
    if(confirmBtn){
      confirmBtn.addEventListener('click', ()=>{
        document.getElementById('duel-screen')?.classList.add('hidden');
        bgmRestoreScene();
        B = null;
        enterFreeRoam({ deferGreeting: true });
      });
    }
  }
  addExp(30); sfx('ok');
  updateHUD();
}

// ========== PANEL ==========
function buildStatsRadarSVG(stats){
  const st = stats || {};
  const cx = 140, cy = 125, R = 74, orbitR = R + 11;
  const G = (typeof window !== 'undefined' && window.Growth) ? window.Growth : null;
  const scale = (G && typeof G.radarScale === 'function') ? (Number(G.radarScale(st)) || 100) : 100;
  const norm = v => Math.max(0.14, Math.min(1, (Number(v) || 0) / scale));
  const b = norm(st.body), m = norm(st.mind), ma = norm(st.mana), ch = norm(st.charm);
  const fmt = n => Number(n.toFixed(1));
  const pt = (r, ang) => [
    fmt(cx + Math.cos(ang) * R * r),
    fmt(cy + Math.sin(ang) * R * r),
  ];
  const ticks = Array.from({length: 8}, (_, i) => {
    const ang = -Math.PI / 2 + i * (Math.PI / 4);
    const major = i % 2 === 0;
    const r1 = orbitR - (major ? 4.5 : 3);
    const r2 = orbitR + (major ? 2.2 : 1.6);
    const x1 = fmt(cx + Math.cos(ang) * r1);
    const y1 = fmt(cy + Math.sin(ang) * r1);
    const x2 = fmt(cx + Math.cos(ang) * r2);
    const y2 = fmt(cy + Math.sin(ang) * r2);
    return `<line class="radar-tick" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${major ? 'rgba(125, 211, 252, 0.72)' : 'rgba(125, 211, 252, 0.42)'}" stroke-width="${major ? '1.25' : '0.9'}" stroke-linecap="round"/>`;
  }).join('');
  const rings = [0.25, 0.5, 0.75, 1].map(r=>{
    const pts = [pt(r, -Math.PI/2), pt(r, 0), pt(r, Math.PI/2), pt(r, Math.PI)].map(p=>p.join(',')).join(' ');
    return r === 1
      ? `<polygon class="radar-outer-ring" points="${pts}" fill="rgba(18, 80, 230, 0.08)" stroke="rgba(56, 189, 248, 0.66)" stroke-width="1.25"/>`
      : `<polygon class="radar-ring" points="${pts}" fill="none" stroke="rgba(125, 211, 252, 0.22)" stroke-width="1"/>`;
  }).join('');
  const vTop = pt(b, -Math.PI/2), vRight = pt(m, 0), vBot = pt(ma, Math.PI/2), vLeft = pt(ch, Math.PI);
  const dataPts = [vTop, vRight, vBot, vLeft].map(p=>p.join(',')).join(' ');
  // 顶点以 translate 定位、菱形用相对坐标，便于刻度变化时 rAF 平滑插值
  const diamondNode = ([x, y]) => {
    const o = 8.2, s = 4.6, c = 1.8;
    return `<g class="radar-node-g" transform="translate(${x} ${y})">` +
      `<polygon class="radar-node-halo" fill="rgba(56, 189, 248, 0.30)" stroke="rgba(125, 211, 252, 0.76)" stroke-width="0.9" points="0,${-o} ${o},0 0,${o} ${-o},0"/>` +
      `<polygon class="radar-dot radar-node" fill="#FFFFFF" stroke="#38BDF8" stroke-width="1.5" points="0,${-s} ${s},0 0,${s} ${-s},0"/>` +
      `<polygon class="radar-node-core" fill="#1250E6" points="0,${-c} ${c},0 0,${c} ${-c},0"/>` +
      `</g>`;
  };
  return `<svg class="stats-radar-svg" viewBox="0 0 280 250" role="img" aria-label="养成四维星象雷达" data-radar-geo="${cx},${cy},${R}" data-radar-r="${[b, m, ma, ch].map(v => v.toFixed(4)).join(',')}" data-radar-scale="${fmt(scale)}">
    <defs>
      <radialGradient id="prismChamberGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.30"/>
        <stop offset="52%" stop-color="#1250E6" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#071229" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="prismRadarFill" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.56"/>
        <stop offset="55%" stop-color="#1250E6" stop-opacity="0.36"/>
        <stop offset="100%" stop-color="#60A5FA" stop-opacity="0.48"/>
      </linearGradient>
      <filter id="prismRadarGlow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="prismBlur"/>
        <feMerge>
          <feMergeNode in="prismBlur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    <circle class="radar-chamber-glow" cx="${cx}" cy="${cy}" r="${R + 8}" fill="url(#prismChamberGlow)"/>
    <circle class="radar-orbit" cx="${cx}" cy="${cy}" r="${orbitR}" fill="none" stroke="rgba(125, 211, 252, 0.28)" stroke-width="0.9" stroke-dasharray="3 6"/>
    ${ticks}
    ${rings}
    <line class="radar-axis" x1="${cx}" y1="${cy-R}" x2="${cx}" y2="${cy+R}" stroke="rgba(125, 211, 252, 0.36)" stroke-width="1"/>
    <line class="radar-axis" x1="${cx-R}" y1="${cy}" x2="${cx+R}" y2="${cy}" stroke="rgba(125, 211, 252, 0.36)" stroke-width="1"/>
    <line class="radar-axis-diag" x1="${fmt(cx-R*0.52)}" y1="${fmt(cy-R*0.52)}" x2="${fmt(cx+R*0.52)}" y2="${fmt(cy+R*0.52)}" stroke="rgba(125, 211, 252, 0.16)" stroke-width="0.85" stroke-dasharray="2 4"/>
    <line class="radar-axis-diag" x1="${fmt(cx+R*0.52)}" y1="${fmt(cy-R*0.52)}" x2="${fmt(cx-R*0.52)}" y2="${fmt(cy+R*0.52)}" stroke="rgba(125, 211, 252, 0.16)" stroke-width="0.85" stroke-dasharray="2 4"/>
    <polygon class="radar-poly" fill="url(#prismRadarFill)" stroke="#38BDF8" stroke-width="2.2" stroke-linejoin="round" filter="url(#prismRadarGlow)" points="${dataPts}"/>
    ${diamondNode(vTop)}
    ${diamondNode(vRight)}
    ${diamondNode(vBot)}
    ${diamondNode(vLeft)}
    <text class="radar-label" x="${cx}" y="18" text-anchor="middle" fill="#FFFFFF" font-size="12.5" font-weight="700">体能</text>
    <text class="radar-val" x="${cx}" y="33" text-anchor="middle" fill="#7DD3FC" font-size="12" font-weight="900">${statInt(st.body)}</text>
    <text class="radar-label" x="${cx+R+18}" y="${cy-2}" text-anchor="start" fill="#FFFFFF" font-size="12.5" font-weight="700">心智</text>
    <text class="radar-val" x="${cx+R+18}" y="${cy+14}" text-anchor="start" fill="#7DD3FC" font-size="12" font-weight="900">${statInt(st.mind)}</text>
    <text class="radar-label" x="${cx}" y="${cy+R+26}" text-anchor="middle" fill="#FFFFFF" font-size="12.5" font-weight="700">魔力适性</text>
    <text class="radar-val" x="${cx}" y="${cy+R+41}" text-anchor="middle" fill="#7DD3FC" font-size="12" font-weight="900">${statInt(st.mana)}</text>
    <text class="radar-label" x="${cx-R-18}" y="${cy-2}" text-anchor="end" fill="#FFFFFF" font-size="12.5" font-weight="700">气质</text>
    <text class="radar-val" x="${cx-R-18}" y="${cy+14}" text-anchor="end" fill="#7DD3FC" font-size="12" font-weight="900">${statInt(st.charm)}</text>
  </svg>`;
}

function openStatsOverlay(){
  return openStatsPanel();
}
function openStatsPanel(){
  closeHudMoreDrawer();
  if((Number(S.ageY) || 0) < 1){
    toast('尚在襁褓之中，待一岁后再观四维星象盘。');
    sfx('bad');
    return;
  }
  if(!S.stats) S.stats = {body:5, mind:15, mana:10, charm:8};
  const body = $('stats-body');
  if(!body){ openPanel('status'); return; }
  const statsOv = $('stats-overlay');
  const wasHidden = !statsOv || statsOv.classList.contains('hidden');
  const sE = flag('named');
  const showFace = !!(sE || (S.ageY || 0) >= 1 || S.alias);
  const sSrc = showFace ? (resolvePortrait('sylvia', 'normal') || resolvePortraitFallback('sylvia', 'normal')) : null;
  const nm = !sE ? (S.alias || '未命名') : (S.alias || S.name || '希尔维亚');
  const totalPower = statInt(S.stats.body) + statInt(S.stats.mind) + statInt(S.stats.mana) + statInt(S.stats.charm);
  const GR = (typeof window !== 'undefined' && window.Growth) ? window.Growth : null;
  const radarScale = (GR && typeof GR.radarScale === 'function') ? (Number(GR.radarScale(S.stats)) || 100) : 100;
  const radarRelative = radarScale > 100;
  const idBarHTML = `<div class="stats-id-bar">
    <div class="stats-id-avatar">${sSrc ? `<img src="${sSrc}" alt="${nm}"/>` : `<span class="stats-id-fallback">✦</span>`}</div>
    <div class="stats-id-meta">
      <div class="stats-id-name">${nm}</div>
      <div class="stats-id-sub">${ageStr()} · ${tierName()}</div>
    </div>
    <div class="stats-id-score"><span>综合潜能</span><b>${totalPower}</b></div>
  </div>`;
  const meta = {
    body:{name:'体能', en:'体魄与剑术', tip:'主导生命上限、物理攻击与物理抗性，决定剑术与近战耐力。'},
    mind:{name:'心智', en:'学识与思辨', tip:'主导法术抗性与研读学习效率，同时润养魔力上限与课程领悟。'},
    mana:{name:'魔力适性', en:'冰水导引', tip:'主导魔力上限与魔法强度，辅以法术抗性，与冰水亲和相得益彰。'},
    charm:{name:'气质', en:'礼仪与风度', tip:'决定交谈契机、伙伴好感增进以及正式场合的社交交涉检定。'},
  };
  const cardsHTML = ['body','mind','mana','charm'].map(k=>{
    const v = Math.max(0, statInt(S.stats[k]));
    const w = Math.max(0, Math.min(100, (Number(S.stats[k]) || 0) / radarScale * 100)).toFixed(1);
    return `<div class="stats-rune-card ${k}">
      <div class="si-top"><span class="si-name">${meta[k].name} <small>${meta[k].en}</small></span><span class="si-val">${v}</span></div>
      <div class="si-bar"><i style="width:${w}%"></i></div>
      <div class="si-tip">${meta[k].tip}</div>
    </div>`;
  }).join('');
  const moodEff = (typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.getMoodEfficiencyInfo === 'function')
    ? window.RaisingHub.getMoodEfficiencyInfo(S.leisure)
    : (()=>{
        const sc = clamp(Math.round(S.leisure == null ? 75 : S.leisure), 0, 100);
        const mul = (GR && typeof GR.moodMul === 'function') ? Number(GR.moodMul(sc)) : 1;
        const pct = Math.round((mul - 1) * 100);
        return {
          label: sc >= 70 ? '惬意' : (sc >= 35 ? '专注' : '小倦'),
          score: sc,
          tone: pct > 0 ? 'pos' : (pct < 0 ? 'neg' : 'flat'),
          shortBadge: pct > 0 ? `修习 +${pct}%` : (pct < 0 ? `修习 ${pct}%` : '常规效率'),
          tip: `当前悠闲度 ${sc}/100：高于 70 享最高 +10% 修习加成，低于 50 效率渐降。`
        };
      })();
  const isBottleneck = !!(GR && typeof GR.isBottlenecked === 'function' && GR.isBottlenecked(S));
  const nextGate = (GR && Array.isArray(GR.TIER_GATES)) ? GR.TIER_GATES[(S.tier || 0) + 1] : null;
  const nextTierTitle = (typeof TIERS !== 'undefined' && TIERS[(S.tier || 0) + 1]) || '';
  const tierStatusHTML = isBottleneck && nextGate
    ? `<span class="sg-item is-bottleneck" data-indie-tip="${escapeText(`当前已达 Lv.${S.lv} 瓶颈，战斗与剧情经验会持续积存；${(S.ageY || 0) >= nextGate.age ? `突破条件已就绪，推进历程即晋升${nextTierTitle}` : `满 ${nextGate.age} 岁后自动突破至${nextTierTitle}并一并结算`}。`)}"><b>${tierName()} · 瓶颈</b><em>${(S.ageY || 0) >= nextGate.age ? `突破${nextTierTitle}就绪` : `满 ${nextGate.age} 岁突破${nextTierTitle}`}</em></span>`
    : (nextGate
        ? `<span class="sg-item" data-indie-tip="${escapeText(`当前 ${tierName()}（Lv.${S.lv}），下一等阶「${nextTierTitle}」门槛为 Lv.${nextGate.lv}${nextGate.age ? `（${nextGate.age} 岁节点突破）` : '（自动晋升）'}。`)}"><b>${tierName()} · Lv.${S.lv}</b><em>下阶 ${nextTierTitle} Lv.${nextGate.lv}</em></span>`
        : `<span class="sg-item"><b>${tierName()} · Lv.${S.lv}</b></span>`);
  const growthStripHTML = `<div class="stats-growth-strip">
    <span class="sg-item is-${escapeText(moodEff.tone)}" data-indie-tip="${escapeText(moodEff.tip)}"><b>心境 · ${escapeText(moodEff.label)}</b><em>${escapeText(moodEff.shortBadge)}</em></span>
    <span class="sg-sep" aria-hidden="true"></span>
    ${tierStatusHTML}
  </div>`;
  const courseEntries = Object.entries(S.courses||{});
  const courseHTML = courseEntries.length
    ? `<div class="scr-list">${courseEntries.map(([id,st])=>{
        const c = COURSES[id];
        const lv = (st && typeof st === 'object') ? (st.lv || 0) : (Number(st) || 0);
        const exp = (st && typeof st === 'object') ? (st.exp || 0) : 0;
        const need = 10 + lv * 5;
        const pct = need ? Math.min(100, Math.round((exp / need) * 100)) : 0;
        const stage = courseStageName(lv);
        const learned = !!(c && c.skill && hasSkill(c.skill.id));
        const tipParts = [];
        if(c && c.teacher) tipParts.push(`导师：${c.teacher}`);
        tipParts.push(`${stage} Lv.${lv}（进度 ${exp}/${need}）`);
        if(c && c.skill){
          tipParts.push(learned ? `已领悟「${c.skill.name}」` : `Lv.${c.skillAt || 3} 领悟「${c.skill.name}」`);
        }
        return `<div class="scr-pill scr-item" data-indie-tip="${escapeText(tipParts.join(' · '))}">
          <div class="scr-item-top">
            <span class="scr-name">${escapeText(c ? c.name : id)}</span>
            <em class="scr-lv">${escapeText(stage)} Lv.${lv}</em>
          </div>
          <div class="scr-prog"><i style="width:${pct}%"></i></div>
        </div>`;
      }).join('')}</div>`
    : `<div class="scr-empty">尚未开启系统课程，可于自由探索底部「课程」择师修习。</div>`;
  body.innerHTML = `
    <div class="stats-split-layout">
      <div class="stats-radar-stage stats-radar-box">
        ${idBarHTML}
        <div class="stats-radar-viewport">
          ${buildStatsRadarSVG(S.stats)}
        </div>
        <div class="stats-radar-caption">维斯特利亚 · 四维星象盘${radarRelative ? `<small class="stats-radar-scale-note" data-indie-tip="四维已突破 100，星象盘按最高项自适应缩放">相对刻度</small>` : ''}</div>
      </div>
      <div class="stats-detail-col">
        ${growthStripHTML}
        <div class="stats-rune-grid">${cardsHTML}</div>
        <div class="stats-course-ribbon">
          <div class="scr-title">课程进阶录</div>
          ${courseHTML}
        </div>
      </div>
    </div>`;
  const avImg = body.querySelector('.stats-id-avatar img');
  if(avImg){
    avImg.onerror = ()=>{
      const fb = resolvePortraitFallback('sylvia', 'normal');
      if(fb && fb !== avImg.getAttribute('src')){ avImg.onerror = null; avImg.src = fb; }
      else if(avImg.parentElement){ avImg.parentElement.innerHTML = '<span class="stats-id-fallback">✦</span>'; }
    };
  }
  // 刻度/数值变化：0.3s 缓动插值雷达多边形与顶点（首开沿用 CSS 展开动画）
  const radarSvg = body.querySelector('.stats-radar-svg');
  if(radarSvg){
    const geo = String(radarSvg.getAttribute('data-radar-geo') || '').split(',').map(Number);
    const toR = String(radarSvg.getAttribute('data-radar-r') || '').split(',').map(Number);
    const fromR = openStatsPanel._lastRadarR;
    openStatsPanel._lastRadarR = toR;
    const changed = Array.isArray(fromR) && fromR.length === 4 && toR.length === 4 && fromR.some((r, i) => Math.abs(r - toR[i]) > 0.002);
    const reduceMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(changed && !reduceMotion && geo.length === 3 && typeof requestAnimationFrame === 'function'){
      const [gx, gy, gR] = geo;
      const angs = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
      const poly = radarSvg.querySelector('.radar-poly');
      const nodes = radarSvg.querySelectorAll('.radar-node-g');
      const apply = rs => {
        const pts = rs.map((r, i) => [(gx + Math.cos(angs[i]) * gR * r).toFixed(1), (gy + Math.sin(angs[i]) * gR * r).toFixed(1)]);
        if(poly) poly.setAttribute('points', pts.map(p => p.join(',')).join(' '));
        nodes.forEach((n, i) => { if(pts[i]) n.setAttribute('transform', `translate(${pts[i][0]} ${pts[i][1]})`); });
      };
      if(poly) poly.style.animation = 'none';
      const t0 = performance.now(), dur = 300;
      const ease = t => 1 - Math.pow(1 - t, 3);
      apply(fromR);
      const step = now => {
        if(!radarSvg.isConnected) return;
        const t = Math.min(1, (now - t0) / dur), e = ease(t);
        apply(fromR.map((r, i) => r + (toR[i] - r) * e));
        if(t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }
  show('stats-overlay', 1);
  if(wasHidden) sfx('modal_open');
}

const MAIN_STAFF_ORDER = ['eclipse_wand', 'north_saint_staff'];
const MAIN_STAFF_DEFS = {
  none: {
    id: 'none',
    name: '徒手导魔',
    shortEffect: '常规构筑 · 零额外耗蓝与暴露风险',
    desc: '不借外物法杖，以自身魔力回路直接构筑术式。常规魔导出力，无额外耗蓝与耳目暴露风险。',
    lore: '希尔维亚自幼锤炼的徒手塑形技艺，徒手构筑沉稳精准，随时可切换随身法器。'
  },
  eclipse_wand: {
    id: 'eclipse_wand',
    name: '晦轮杖',
    shortEffect: '100% 真实魔伤 · +24% MaxMP 额外耗蓝 · 随心塑形无滞碍',
    desc: '外层黑曜星环嵌合冰晶棱芯的短杖。施法视作 100% 真实魔伤、随心塑形无滞碍，额外耗蓝 +24% 最大魔力；希尔维亚永不触发日蚀。',
    lore: '公爵府卷宗移交保管的「静止的日蚀」，深蓝杖身悬着无声旋转的冰蓝细环。'
  },
  north_saint_staff: {
    id: 'north_saint_staff',
    name: '极北圣晶杖',
    shortEffect: '魔导威力 +14% · 会心威势 +10% · 魔力增幅耗损降低 10%',
    desc: '极北寒晶雕琢的圣域法杖。魔导威力 +14%、会心威势 +10%，魔力增幅耗损降低 10%。',
    lore: '凝萃极北冻土终年不化之冰髓而成的白银圣杖，杖首六棱冰晶清辉凛然。'
  }
};

function getItemArtRegistrySafe(){
  if(typeof window !== 'undefined' && window.ItemArtRegistry) return window.ItemArtRegistry;
  if(typeof ItemArtRegistry !== 'undefined' && ItemArtRegistry) return ItemArtRegistry;
  return null;
}

function getItemArtMetaSafe(keyOrItem){
  const reg = getItemArtRegistrySafe();
  if(reg && typeof reg.getItem === 'function'){
    try { return reg.getItem(keyOrItem) || null; } catch(e){ return null; }
  }
  return null;
}

function renderItemArtSafe(keyOrItem, opts){
  const o = opts || {};
  const reg = getItemArtRegistrySafe();
  if(reg && typeof reg.renderIconHTML === 'function'){
    try { return reg.renderIconHTML(keyOrItem, o); } catch(e){}
  }
  const sz = Number(o.size) > 0 ? Math.round(Number(o.size)) : 32;
  const extraCls = o.className || o.cls || '';
  const cls = (`item-art-svg item-art-fallback${extraCls ? ' ' + extraCls : ''}`).trim();
  const ariaAttr = (o.decorative || o.ariaHidden)
    ? ' aria-hidden="true"'
    : ` role="img" aria-label="${escapeText(o.alt || '魔导棱镜')}"`;
  return `<svg class="${escapeText(cls)}" width="${sz}" height="${sz}" viewBox="0 0 36 36" fill="none"${ariaAttr}><polygon points="18,4 29,18 18,32 7,18" fill="rgba(22,88,235,0.08)" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><polygon points="18,9.5 24,18 18,26.5 12,18" fill="rgba(56,189,248,0.16)" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><line x1="7" y1="18" x2="29" y2="18" stroke="currentColor" stroke-width="1" opacity="0.55"/><circle cx="18" cy="18" r="1.8" fill="currentColor"/></svg>`;
}

function hasOwnedStaff(staffId){
  if(staffId === 'none') return true;
  if(!S) return false;
  const inv = Array.isArray(S.inv) ? S.inv : [];
  const fl = S.flags || {};
  if(staffId === 'eclipse_wand'){
    return !!(
      inv.some(it => it && (it.id === 'eclipse_wand' || it.id === 'wand_eclipse' || it.id === 'eclipse_staff' || (it.name && (it.name.includes('晦轮') || it.name.includes('静止的日蚀'))))) ||
      fl.got_eclipse_wand || fl.has_eclipse_wand || fl.ch_interlude_white_night
    );
  }
  if(staffId === 'north_saint_staff'){
    return !!(
      inv.some(it => it && (it.id === 'north_saint_staff' || it.id === 'saint_staff' || it.id === 'north_staff' || it.id === 'polar_saint_staff' || (it.name && (it.name.includes('极北圣晶') || it.name.includes('圣晶杖'))))) ||
      fl.got_north_saint_staff || fl.has_north_saint_staff || fl.north_saint_staff
    );
  }
  return false;
}

function getOwnedMainStaves(){
  return MAIN_STAFF_ORDER.filter(hasOwnedStaff);
}

function getEquippedMainStaff(){
  const cur = S && S.equippedStaff;
  if(cur === 'eclipse_wand' || cur === 'north_saint_staff') return cur;
  return 'none';
}

function equipMainStaff(staffId){
  const nextId = (staffId == null || staffId === '') ? 'none' : String(staffId);
  if(!MAIN_STAFF_DEFS[nextId]) return false;
  if(nextId !== 'none' && !hasOwnedStaff(nextId)){
    toast('尚未获得该法杖');
    sfx('bad');
    return false;
  }
  const previousSlots = WalletEconomy.slotsUsed();
  S.equippedStaff = nextId;
  notifyWalletSlotsChanged(previousSlots);
  save();
  sfx(nextId === 'none' ? 'tab_switch' : 'ok');
  toast(nextId === 'none'
    ? '已卸下法杖，切换为徒手导魔'
    : `已装备随身法杖：${MAIN_STAFF_DEFS[nextId].name}`);
  const panelEl = $('panel');
  if(panelEl && !panelEl.classList.contains('hidden')){
    const activeTabBtn = panelEl.querySelector('#panel-tabs .ptab.on');
    const activeTab = (activeTabBtn && activeTabBtn.dataset && activeTabBtn.dataset.t) || 'status';
    openPanel(activeTab);
  } else {
    const popEl = $('sys-popup');
    const popBody = popEl && !popEl.classList.contains('hidden') ? popEl.querySelector('.sp-body') : null;
    if(popBody && popBody.querySelector('.sys-chronicle')){
      popBody.innerHTML = statusPanelHTML();
      ensureStatusPanelDelegation(popEl);
    }
  }
  return true;
}

function openStaffInventoryFromStatus(ev){
  if(ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
  const cur = getEquippedMainStaff();
  const owned = getOwnedMainStaves();
  const selKey = cur !== 'none'
    ? `staff:${cur}`
    : (owned.length ? `staff:${owned[0]}` : null);
  openPanel('inv', { filter: 'gear', selectKey: selKey, fromTab: true });
}

function cycleMainStaffQuick(ev){
  if(ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
  const owned = getOwnedMainStaves();
  if(!owned.length){
    openStaffInventoryFromStatus(ev);
    return;
  }
  const ring = ['none'].concat(owned);
  const cur = getEquippedMainStaff();
  const idx = ring.indexOf(cur);
  const next = ring[(idx + 1) % ring.length];
  equipMainStaff(next);
}

function handleStatusPanelDelegatedClick(e){
  if(!e || !e.target || typeof e.target.closest !== 'function') return;
  const cycleBtn = e.target.closest('[data-staff-cycle="1"]');
  if(cycleBtn){
    cycleMainStaffQuick(e);
    return;
  }
  const invBtn = e.target.closest('[data-open-staff-inv="1"]');
  if(invBtn){
    openStaffInventoryFromStatus(e);
    return;
  }
  const statsBtn = e.target.closest('[data-open-stats-overlay="1"]');
  if(statsBtn){
    if(typeof e.stopPropagation === 'function') e.stopPropagation();
    show('panel', 0);
    openStatsOverlay();
  }
}

function ensureStatusPanelDelegation(container){
  if(!container || container._statusPanelDelegated || typeof container.addEventListener !== 'function') return;
  container._statusPanelDelegated = true;
  container.addEventListener('click', handleStatusPanelDelegatedClick);
}

// 单一数据源：右上角「状态」面板与剧情里的系统面板共用此渲染（保证数值永远一致）
function statusPanelHTML(){
  const named = flag('named');
  const nm = !named ? '？？？（未命名）' : (S.alias || S.name);
  const ageFallback = PORTRAIT_FILES[`sylvia_${portraitTierName(portraitTierForAge(S.ageY))}_normal`] || PORTRAIT_FILES.sylvia_child_normal;
  const showPortrait = !!(named || (S.ageY || 0) >= 1 || S.alias);
  const src = showPortrait
    ? (resolvePortrait('sylvia', 'normal') || resolvePortraitFallback('sylvia', 'normal') || ageFallback)
    : null;
  const expPct = S.next ? Math.min(100, Math.round((Math.floor(S.exp) / S.next) * 100)) : 0;
  const GRW = (typeof window !== 'undefined' && window.Growth) ? window.Growth : null;
  let combatBd = null;
  try { combatBd = (GRW && typeof GRW.combatBreakdown === 'function') ? GRW.combatBreakdown(S) : null; } catch(e){ combatBd = null; }
  const bdTip = k => {
    const d = combatBd && combatBd[k];
    if(!d) return '';
    const parts = [`年龄成长 ${Math.floor(d.age || 0)}`, `等级 ${Math.floor(d.lv || 0)}`, `四维 ${Math.floor(d.dim || 0)}`];
    const bonus = Math.floor(Number(d.bonus) || 0);
    if(bonus) parts.push(`奇遇 ${bonus > 0 ? '+' : ''}${bonus}`);
    return ` data-indie-tip="${escapeText(parts.join(' · '))}"`;
  };
  let isBottleneck = false;
  try { isBottleneck = !!(GRW && typeof GRW.isBottlenecked === 'function' && GRW.isBottlenecked(S)); } catch(e){ isBottleneck = false; }
  const nextTierName = (typeof TIERS !== 'undefined' && TIERS[(S.tier || 0) + 1]) || '下一等阶';
  const bottleneckTip = isBottleneck
    ? ` data-indie-tip="${escapeText(`已达 Lv.${S.lv} 瓶颈，突破至${nextTierName}（Lv.${(S.lv || 0) + 1}）后积存经验将一并结算`)}"`
    : '';
  const hpPct = S.mhp ? Math.min(100, Math.round((S.hp / S.mhp) * 100)) : 0;
  const mpPct = S.mmp ? Math.min(100, Math.round((S.mp / S.mmp) * 100)) : 0;
  const stPct = S.mst ? Math.min(100, Math.round((S.st / S.mst) * 100)) : 0;
  const picksLen = Array.isArray(S.picksDone) ? S.picksDone.length : (Number(S.picksDone) || 0);
  const braveGiftKnown = !!(flag('brave_gift_known') || (S.ageY || 0) > 0 || picksLen > 0 || S.phase !== 'prologue');
  const starsHTML = Array.from({length:7}, (_,i)=>`<span class="sc-star-node${i < picksLen ? ' lit' : ''}" data-indie-tip="勇者之赐 第${i+1}星"></span>`).join('');
  const constellationHTML = braveGiftKnown
    ? `<div class="sc-constellation">
        <div class="sc-const-head"><span>勇者之赐命盘</span><em>${picksLen}/7</em></div>
        <div class="sc-const-nodes">${starsHTML}</div>
      </div>`
    : '';
  const initialCrestHTML = `<div class="sc-portrait-fallback sc-portrait-crest" aria-label="初始纹章"><svg viewBox="0 0 48 48" width="42" height="42" fill="none" aria-hidden="true"><path d="M24 5L38 13V25.5C38 33.8 32 39.8 24 43C16 39.8 10 33.8 10 25.5V13L24 5Z" stroke="#1658EB" stroke-width="1.35" fill="rgba(56,189,248,0.14)"/><polygon points="24,13 27.2,20.8 35,24 27.2,27.2 24,35 20.8,27.2 13,24 20.8,20.8" stroke="#38BDF8" stroke-width="1.15" fill="rgba(255,255,255,0.45)"/><circle cx="24" cy="24" r="2.4" fill="#1658EB"/></svg></div>`;
  const curStaffId = getEquippedMainStaff();
  const curStaff = MAIN_STAFF_DEFS[curStaffId] || MAIN_STAFF_DEFS.none;
  const ownedStaves = getOwnedMainStaves();
  const staffArtHTML = renderItemArtSafe(curStaffId, {
    size: 40,
    className: 'sc-staff-art',
    alt: curStaff.name,
    decorative: true
  });
  const staffQuickBtn = ownedStaves.length > 0
    ? `<button type="button" class="sc-staff-switch-btn" data-staff-cycle="1" data-indie-tip="快捷切换随身法杖">${curStaffId === 'none' ? '切装' : '换杖'}</button>`
    : '';
  const staffStripHTML = `<div class="sc-staff-strip">
    <span class="sc-staff-label">随身法杖</span>
    <div class="sc-staff-list">
      <button type="button" class="sc-staff-card${curStaffId !== 'none' ? ' active equipped' : ''}" data-staff-id="${escapeText(curStaffId)}" data-open-staff-inv="1" data-indie-tip="点击前往背包法器栏查看与切装">
        <span class="sc-staff-ico" aria-hidden="true">${staffArtHTML}</span>
        <span class="sc-staff-info">
          <span class="sc-staff-name">${escapeText(curStaff.name)}${curStaffId !== 'none' ? '<span class="sc-staff-eq">已执</span>' : '<span class="sc-staff-tag">默认</span>'}</span>
          <small class="sc-staff-desc">${escapeText(curStaff.shortEffect)}</small>
        </span>
        <span class="sc-staff-go" aria-hidden="true">法器栏 →</span>
      </button>
      ${staffQuickBtn}
    </div>
  </div>`;
  let relicStripHTML = '';
  if(typeof RelicsAndEvents !== 'undefined' && RelicsAndEvents.getActiveRelicsForBattle){
    const eq = (Array.isArray(S.equippedRelics) ? S.equippedRelics : []).filter(Boolean);
    const cat = RelicsAndEvents.RELICS_CATALOG || RelicsAndEvents.RELICS || {};
    const rawSyns = RelicsAndEvents.getActiveSynergies ? RelicsAndEvents.getActiveSynergies(eq) : [];
    const syns = Array.isArray(rawSyns) ? rawSyns : [];
    if(eq.length || syns.length){
      relicStripHTML = `<div class="sc-relic-strip">
        <span class="sc-relic-label">随身铭记</span>
        ${eq.map(id=>{
          const rDef = cat[id];
          const rName = (rDef && rDef.name) || id;
          const rTitle = (rDef && rDef.effectText) || rName;
          const rArt = renderItemArtSafe(id, { size: 22, alt: rName, decorative: true });
          return `<span class="sc-relic-chip has-item-art" data-relic-id="${escapeText(id)}" data-indie-tip="${escapeText(rTitle)}">${rArt}<span class="sc-relic-name">${escapeText(rName)}</span></span>`;
        }).join('')}
        ${syns.map(sy=>`<span class="sc-synergy-pill">✦ ${escapeText(sy.name)} (${sy.count})</span>`).join('')}
      </div>`;
    }
  }
  const astrolabeSVG = `<svg class="sc-astrolabe-ring" viewBox="0 0 200 200" fill="none" aria-hidden="true">
    <circle cx="100" cy="100" r="94" stroke="currentColor" stroke-width="0.9" stroke-dasharray="4 6" opacity="0.55"/>
    <circle cx="100" cy="100" r="78" stroke="currentColor" stroke-width="1" opacity="0.4"/>
    <polygon points="100,14 174,57 174,143 100,186 26,143 26,57" stroke="currentColor" stroke-width="0.85" opacity="0.34"/>
    <polygon points="100,26 116,84 174,100 116,116 100,174 84,116 26,100 84,84" stroke="currentColor" stroke-width="0.75" opacity="0.3"/>
    <line x1="100" y1="6" x2="100" y2="20" stroke="currentColor" stroke-width="1.2" opacity="0.65"/>
    <line x1="100" y1="180" x2="100" y2="194" stroke="currentColor" stroke-width="1.2" opacity="0.65"/>
    <line x1="6" y1="100" x2="20" y2="100" stroke="currentColor" stroke-width="1.2" opacity="0.65"/>
    <line x1="180" y1="100" x2="194" y2="100" stroke="currentColor" stroke-width="1.2" opacity="0.65"/>
  </svg>`;
  return `<div class="sys-chronicle">
    <div class="sc-portrait-col">
      <div class="sc-portrait-frame">
        ${astrolabeSVG}
        ${src ? `<img class="sc-portrait-img" src="${src}" alt="${nm}"/>` : initialCrestHTML}
      </div>
      <div class="sc-name-plate">
        <div class="sc-display-name"><b>名字</b> ${nm}</div>
        <div class="sc-phase-sub"><b>阶段</b> ${phaseName()} · <b>日期</b> ${dateStr()}</div>
      </div>
      <div class="sc-crest-row">
        <span class="sc-lv-badge"><b>等级</b> Lv.${S.lv}</span>
        <span class="sc-tier-seal"><b>等阶</b> ${tierName()}</span>
      </div>
      <div class="sc-exp-wrap${isBottleneck ? ' is-bottleneck' : ''}"${bottleneckTip}>
        <div class="sc-exp-head"><span><b>经验</b> ${Math.floor(S.exp)}/${S.next}${isBottleneck ? ' · 瓶颈' : ''}</span><span>${expPct}%</span></div>
        <div class="sc-exp-track"><i class="sc-exp-fill" style="width:${expPct}%"></i></div>
      </div>
      ${constellationHTML}
    </div>
    <div class="sc-data-col">
      <div class="sc-vitals">
        <div class="sc-vital-row hp">
          <div class="sc-vital-head"><span class="sc-vital-lbl"${bdTip('mhp')}><b>生命</b> ${Math.floor(S.hp)}/${Math.floor(S.mhp)}</span><span class="sc-vital-val">${hpPct}%</span></div>
          <div class="sc-vital-track"><i class="sc-vital-fill" style="width:${hpPct}%"></i></div>
        </div>
        <div class="sc-vital-row mp">
          <div class="sc-vital-head"><span class="sc-vital-lbl"${bdTip('mmp')}><b>魔力值</b> ${Math.floor(S.mp)}/${Math.floor(S.mmp)}</span><span class="sc-vital-val">${mpPct}%</span></div>
          <div class="sc-vital-track"><i class="sc-vital-fill" style="width:${mpPct}%"></i></div>
        </div>
        <div class="sc-vital-row st">
          <div class="sc-vital-head"><span class="sc-vital-lbl"><b>体力</b> ${S.st}/${S.mst}</span><span class="sc-vital-val">${stPct}%</span></div>
          <div class="sc-vital-track"><i class="sc-vital-fill" style="width:${stPct}%"></i></div>
        </div>
      </div>
      <div class="sc-attr-matrix">
        <div class="sc-attr-tile atk"${bdTip('atk')}><b>攻击</b> ${Math.floor(S.atk)}<span class="sc-attr-en">物理攻击</span></div>
        <div class="sc-attr-tile mag"${bdTip('mag')}><b>魔力</b> ${Math.floor(S.mag)}<span class="sc-attr-en">魔法强度</span></div>
        <div class="sc-attr-tile pdef"${bdTip('pdef')}><b>物抗</b> ${Math.floor(S.pdef)}<span class="sc-attr-en">物理抗性</span></div>
        <div class="sc-attr-tile mdef"${bdTip('mdef')}><b>法抗</b> ${Math.floor(S.mdef)}<span class="sc-attr-en">法术抗性</span></div>
      </div>
      <div class="sc-meta-grid">
        <div class="sc-meta-item"><b>年龄</b> ${ageStr()}</div>
        <div class="sc-meta-item"><b>持有钱币</b> ${WalletEconomy.format(WalletEconomy.total())}</div>
        <div class="sc-meta-item sc-meta-wide"><b>亲和</b> <span class="sc-elem-group"><span class="sc-elem-pill ice">✦ 冰</span><span class="sc-elem-pill water">◇ 水</span></span></div>
      </div>
      ${staffStripHTML}
      ${relicStripHTML}
    </div>
  </div>`;
}

const SAVE_SLOTS_KEY = 'ojousama_manual_slots_v1';
function loadManualSlots(){
  try {
    const sa = getStorageAdapter();
    if(sa && typeof sa.readVersioned === 'function'){
      const res = sa.readVersioned(SAVE_SLOTS_KEY);
      if(res && res.ok && res.data && typeof res.data === 'object' && !Array.isArray(res.data)){
        return res.data;
      }
      return {};
    }
    const d = JSON.parse(localStorage.getItem(SAVE_SLOTS_KEY) || '{}');
    return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {};
  } catch(e){ return {}; }
}
function writeManualSlots(slots){
  try {
    const payload = (slots && typeof slots === 'object' && !Array.isArray(slots)) ? slots : {};
    const sa = getStorageAdapter();
    if(sa && typeof sa.writeVersioned === 'function'){
      sa.writeVersioned(SAVE_SLOTS_KEY, payload, 2);
      return;
    }
    localStorage.setItem(SAVE_SLOTS_KEY, JSON.stringify(payload));
  } catch(e){}
}
function formatSlotTime(ts){
  if(!ts) return '';
  try{
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getMonth()+1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }catch(e){ return ''; }
}
function saveToManualSlot(slotId){
  if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.saveToSlot === 'function'){
    const res = window.VNUx.saveToSlot(Number(slotId));
    if(res && res.ok) sfx('ok');
    openPanel('saves');
    return res;
  }
  const slots = loadManualSlots();
  slots[String(slotId)] = {
    version: 2,
    slotId: Number(slotId),
    ts: Date.now(),
    meta: {
      name: !flag('named') ? '？？？' : (S.alias || S.name || '希尔维亚'),
      ageStr: ageStr(),
      phaseName: phaseName(),
      locName: LOCS[S.loc]?.name || S.loc || '',
      chapterTitle: dateStr() + ' · ' + (LOCS[S.loc]?.name || S.loc || ''),
      lv: S.lv || 1,
      money: WalletEconomy.total(),
      savedAt: formatSlotTime(Date.now())
    },
    state: JSON.parse(JSON.stringify(S))
  };
  writeManualSlots(slots);
  sfx('ok');
  toast(`已保存至档案槽位 ${slotId}`);
  openPanel('saves');
}
function syncLocUnlocksForState(){
  Object.values(LOCS).forEach(L=>{ L.unlock = false; });
  ['nursery','hallway','parlor','garden','dining'].forEach(id=>{ if(LOCS[id]) LOCS[id].unlock = true; });
  if(S.ageY >= 1){ if(LOCS.study) LOCS.study.unlock = true; if(LOCS.training) LOCS.training.unlock = true; }
  if(S.ageY >= 2){ if(LOCS.kitchen) LOCS.kitchen.unlock = true; if(LOCS.balcony) LOCS.balcony.unlock = true; }
  if(S.ageY >= 4){ if(LOCS.chapel) LOCS.chapel.unlock = true; if(LOCS.town) LOCS.town.unlock = true; }
  if(S.ageY >= 6){ if(LOCS.cellar) LOCS.cellar.unlock = true; }
  if(S.ageY >= 8){ if(LOCS.ownroom) LOCS.ownroom.unlock = true; }
  if(flag('ch_beach') && LOCS.beach) LOCS.beach.unlock = true;
  if((S.phase === 'finale' || flag('can_secret')) && LOCS.secret) LOCS.secret.unlock = true;
  if(S.phase === 'academy' || S.phase === 'journey' || S.phase === 'finale'){
    Object.values(LOCS).forEach(L=>{
      if(L.area === '魔法大学') L.unlock = true;
    });
    if(LOCS.market) LOCS.market.unlock = true;
  }
  if(S.phase === 'journey' || S.phase === 'finale'){
    ['road','jikan','chenglan_guild','northforest','town','market'].forEach(id=>{
      if(LOCS[id]) LOCS[id].unlock = true;
    });
    if(flag('ch_distant_wind_1') && LOCS.ice_canyon) LOCS.ice_canyon.unlock = true;
  }
  if(S.loc && LOCS[S.loc]) LOCS[S.loc].unlock = true;
}
function loadFromManualSlot(slotId){
  if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.loadFromSlot === 'function'){
    const res = window.VNUx.loadFromSlot(Number(slotId));
    if(res && res.ok){
      window.S = S;
      sfx('ok');
    }
    return res;
  }
  const slots = loadManualSlots();
  const entry = slots[String(slotId)] || slots[slotId];
  const rawState = entry && (entry.state || entry.data);
  if(!entry || !rawState){ toast('该槽位尚无记录'); return; }
  if(WalletEconomy.migrateState(rawState)){
    if(entry.meta && typeof entry.meta === 'object'){
      entry.meta.money = WalletEconomy.total(rawState);
      delete entry.meta.gold;
    }
    writeManualSlots(slots);
  }
  const raw = migrateStorySave(rawState);
  S = Object.assign(baseState(), raw);
  stageLoadPending = true;
  if(typeof window !== 'undefined') window.S = S;
  if(typeof BranchingDirector !== 'undefined' && BranchingDirector.ensureCausalState){
    BranchingDirector.ensureCausalState(S);
  }
  if(typeof RelicsAndEvents !== 'undefined' && RelicsAndEvents.ensureRelicsState){
    RelicsAndEvents.ensureRelicsState(S);
  }
  currentScene = null;
  storyChain = null;
  roamDialogActive = false;
  if(typeof document !== 'undefined' && document.body) document.body.classList.remove('roam', 'roam-dialog');
  bgmLoc = null;
  syncLocUnlocksForState();
  save();
  const preHideRoamDialog = shouldPreHideDialogOnRoamLoad();
  if(preHideRoamDialog){
    if(typeof document !== 'undefined' && document.body) document.body.classList.add('roam');
    setDialogHidden(true);
  } else {
    setDialogHidden(false);
  }
  show('panel', 0);
  show('title-screen', 0);
  uiShow();
  show('game-screen', 1);
  updateHUD();
  updateLocBar();
  if(resumePendingStories()) return;
  if(checkStoryGates()) return;
  if(S.freeRoam) enterFreeRoam({ restoreLoc: true, deferGreeting: true });
  else playLines([{text:`（读取档案 ${slotId}）${dateStr()} · ${LOCS[S.loc]?.name||''}`, freeRoam:true}], null, { roamDialog: true });
}
function deleteManualSlot(slotId){
  if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.deleteSlot === 'function'){
    window.VNUx.deleteSlot(Number(slotId));
    sfx('click');
    openPanel('saves');
    return;
  }
  const slots = loadManualSlots();
  delete slots[String(slotId)];
  delete slots[slotId];
  writeManualSlots(slots);
  toast(`已清理档案槽位 ${slotId}`);
  openPanel('saves');
}
function getUnlockedChaptersList(){
  const chaps = (typeof STORY_CHAPTERS !== 'undefined') ? STORY_CHAPTERS : (typeof window !== 'undefined' && Array.isArray(window.STORY_CHAPTERS) ? window.STORY_CHAPTERS : []);
  return chaps.filter(ch => {
    if(!ch || !ch.id || !SCENES[ch.id] || ch.id === 's_ending_menu') return false;
    if(ch.id === 's_start') return true;
    const gateKeys = STORY_GATE_BY_SCENE[ch.id] || [];
    if(gateKeys.some(k => !!flag(k))) return true;
    if(ch.flag && flag(ch.flag)) return true;
    return false;
  });
}

const INV_GB_FILTERS = [
  { id: 'all',   label: '全部' },
  { id: 'gear',  label: '法器与铭记' },
  { id: 'story', label: '剧情信物' },
  { id: 'cozy',  label: '茶点与赠礼' },
  { id: 'coin',  label: '硬币' }
];
const _invUiState = {
  filter: 'all',
  selectedKey: null,
  lastIdx: 0
};

function isInvItemStaffMatch(it, staffId){
  if(!it) return false;
  const id = it.id || '';
  const nm = it.name || '';
  if(staffId === 'eclipse_wand'){
    return id === 'eclipse_wand' || id === 'wand_eclipse' || id === 'eclipse_staff' || nm.includes('晦轮') || nm.includes('静止的日蚀');
  }
  if(staffId === 'north_saint_staff'){
    return id === 'north_saint_staff' || id === 'saint_staff' || id === 'north_staff' || id === 'polar_saint_staff' || nm.includes('极北圣晶') || nm.includes('圣晶杖');
  }
  return false;
}

function collectGraphicalInventoryEntries(){
  const entries = [];
  const coveredStaffIds = new Set();
  const coveredRelicIds = new Set();
  const invArr = Array.isArray(S && S.inv) ? S.inv : [];

  // 1. 法器（已拥有的随身法杖）
  const curStaffId = getEquippedMainStaff();
  getOwnedMainStaves().forEach(staffId => {
    const def = MAIN_STAFF_DEFS[staffId];
    if(!def) return;
    coveredStaffIds.add(staffId);
    const art = getItemArtMetaSafe(staffId);
    const invMatch = invArr.find(it => isInvItemStaffMatch(it, staffId));
    entries.push({
      key: `staff:${staffId}`,
      itemId: staffId,
      artKey: staffId,
      kind: 'staff',
      filterGroup: 'gear',
      name: def.name,
      categoryLabel: '随身法器',
      qty: 1,
      showQty: false,
      equipped: curStaffId === staffId,
      effectText: def.shortEffect,
      desc: (art && art.desc) || def.desc,
      lore: (art && art.lore) || def.lore || (invMatch && invMatch.desc) || ''
    });
  });

  // 2. 随身铭记（已解锁的 RELICS_CATALOG 铭记）
  if(typeof RelicsAndEvents !== 'undefined' && (RelicsAndEvents.RELICS_CATALOG || RelicsAndEvents.RELICS)){
    if(typeof RelicsAndEvents.ensureRelicsState === 'function'){
      try { RelicsAndEvents.ensureRelicsState(S); } catch(e){}
    }
    const cat = RelicsAndEvents.RELICS_CATALOG || RelicsAndEvents.RELICS || {};
    const order = Array.isArray(RelicsAndEvents.RELIC_ORDER) ? RelicsAndEvents.RELIC_ORDER : Object.keys(cat);
    const eqRelics = Array.isArray(S && S.equippedRelics) ? S.equippedRelics : [];
    order.forEach(rid => {
      const def = cat[rid];
      if(!def) return;
      const unlocked = (typeof RelicsAndEvents.isRelicUnlocked === 'function')
        ? RelicsAndEvents.isRelicUnlocked(rid, S)
        : !!(S && S.relicsUnlocked && S.relicsUnlocked[rid]);
      if(!unlocked) return;
      coveredRelicIds.add(rid);
      const art = getItemArtMetaSafe(rid);
      entries.push({
        key: `relic:${rid}`,
        itemId: rid,
        artKey: rid,
        kind: 'relic',
        filterGroup: 'gear',
        name: def.name || (art && art.name) || rid,
        categoryLabel: def.owner ? `随身铭记 · ${def.owner}` : '随身铭记',
        qty: 1,
        showQty: false,
        equipped: eqRelics.includes(rid),
        effectText: def.effectText || (art && art.desc) || '',
        desc: def.tag ? `铭记特性：${def.tag}` : ((art && art.desc) || def.effectText || ''),
        lore: def.lore || (art && art.lore) || ''
      });
    });
  }

  // 3. 剧情信物与消耗品（聚合 S.inv，保持原数组不变且不吞掉别名独立信物）
  const invGrouped = [];
  const invByKey = Object.create(null);
  invArr.forEach(it => {
    if(!it) return;
    if(coveredStaffIds.has('eclipse_wand') && isInvItemStaffMatch(it, 'eclipse_wand')) return;
    if(coveredStaffIds.has('north_saint_staff') && isInvItemStaffMatch(it, 'north_saint_staff')) return;
    if(it.id && coveredRelicIds.has(it.id)) return;
    const rawKey = it.id || it.name || 'item';
    const addQty = Math.max(1, Number(it.qty) || 1);
    if(invByKey[rawKey]){
      invByKey[rawKey].qty += addQty;
    } else {
      const rec = { item: it, qty: addQty, rawKey };
      invByKey[rawKey] = rec;
      invGrouped.push(rec);
    }
  });
  invGrouped.forEach(({ item: it, qty, rawKey }) => {
    const isCookie = it.id === 'cookie';
    const art = getItemArtMetaSafe(it);
    const desc = it.desc || (art && art.desc) || '随身收纳的纪念小物。';
    const lore = (art && art.lore && art.lore !== desc) ? art.lore : '';
    entries.push({
      key: `inv:${rawKey}`,
      itemId: it.id || rawKey,
      artKey: it,
      kind: isCookie ? 'consumable' : 'story',
      filterGroup: 'story',
      name: it.name || (art && art.name) || it.id || '未知物品',
      categoryLabel: isCookie ? '随身消耗品' : '剧情信物',
      qty,
      showQty: qty > 1 || isCookie,
      equipped: false,
      effectText: isCookie ? '食用后立即恢复 1 点体力（不超过当前体力上限）。' : ((art && art.desc && art.desc !== desc) ? art.desc : ''),
      desc,
      lore
    });
  });

  // 4. 茶点与赠礼（聚合 S.cozyBag，保持原对象不变）
  const cozyBag = (S && S.cozyBag && typeof S.cozyBag === 'object' && !Array.isArray(S.cozyBag)) ? S.cozyBag : {};
  const rh = (typeof window !== 'undefined' && window.RaisingHub) ? window.RaisingHub : null;
  const shopCatalog = (rh && Array.isArray(rh.COZY_SHOP_CATALOG)) ? rh.COZY_SHOP_CATALOG : [];
  const shopById = Object.create(null);
  const orderedCozyIds = [];
  shopCatalog.forEach(item => {
    if(item && item.id){
      shopById[item.id] = item;
      if((Number(cozyBag[item.id]) || 0) > 0) orderedCozyIds.push(item.id);
    }
  });
  Object.keys(cozyBag).forEach(cid => {
    if(!shopById[cid] && (Number(cozyBag[cid]) || 0) > 0) orderedCozyIds.push(cid);
  });
  orderedCozyIds.forEach(cid => {
    const cnt = Math.floor(Number(cozyBag[cid]) || 0);
    if(cnt <= 0) return;
    const shopItem = shopById[cid] || null;
    const art = getItemArtMetaSafe(cid);
    const desc = (shopItem && shopItem.desc) || (art && art.desc) || '于各地集市货摊购入的心意物件。';
    const lore = (art && art.lore && art.lore !== desc) ? art.lore : '';
    entries.push({
      key: `cozy:${cid}`,
      itemId: cid,
      artKey: cid,
      kind: 'cozy',
      filterGroup: 'cozy',
      name: (shopItem && shopItem.name) || (art && art.name) || cid,
      categoryLabel: (shopItem && shopItem.tag) ? `茶点赠礼 · ${shopItem.tag}` : '茶点与赠礼',
      qty: cnt,
      showQty: true,
      equipped: false,
      effectText: (shopItem && shopItem.effectDesc) || '',
      desc,
      lore
    });
  });

  if(WalletEconomy.isBackpackUnlocked()){
    for(const [denom, qty] of Object.entries(WalletEconomy.bagCoins())){
      if(!qty) continue;
      const itemId = `coin_${denom}`;
      entries.push({
        key: `coin:${denom}`, itemId, artKey: itemId, kind: 'coin', filterGroup: 'coin',
        name: WALLET_COIN_NAMES[denom], categoryLabel: '背包硬币', qty, showQty: true,
        desc: `每枚面值 ${WalletEconomy.format(WalletEconomy.DENOMINATIONS[denom])}，占用一格。`
      });
    }
  }

  return entries;
}

function renderInvDetailCardHTML(entry, isBabyInv){
  if(!entry){
    if(isBabyInv){
      return `<div class="inv-gb-detail-empty">摇篮旁暂未收置随身物件，待日后添置心爱小物便可在此细看。</div>`;
    }
    return `<div class="inv-gb-detail-empty">点击左侧任意 76px 格子，或使用方向键 ↑↓←→ 切换选中，即可在此精鉴实图并执行佩装、食用或赠礼。</div>`;
  }
  const heroArt = renderItemArtSafe(entry.artKey, {
    size: 148,
    alt: entry.name,
    eager: true
  });
  let statusBadge = '';
  if(entry.equipped){
    statusBadge = `<span class="inv-gb-eq-tag">${entry.kind === 'staff' ? '✦ 当前佩执' : '✦ 已佩带'}</span>`;
  }
  const qtyBadge = entry.kind === 'coin' ? `<span class="inv-gb-state">${entry.qty} 枚</span>` :
    entry.qty > 1 ? `<span class="inv-gb-state">持有 ×${entry.qty}</span>` : '';

  let actionsHTML = '';
  if(entry.kind === 'staff'){
    actionsHTML = entry.equipped
      ? `<button type="button" class="inv-gb-btn unequip" data-equip-staff="none">卸下法杖（改用徒手）</button>`
      : `<button type="button" class="inv-gb-btn" data-equip-staff="${escapeText(entry.itemId)}">佩执此杖</button>`;
  } else if(entry.kind === 'relic'){
    const maxRel = (typeof RelicsAndEvents !== 'undefined' && RelicsAndEvents.MAX_EQUIPPED_RELICS) || 3;
    const eqCount = Array.isArray(S && S.equippedRelics) ? S.equippedRelics.length : 0;
    actionsHTML = entry.equipped
      ? `<button type="button" class="inv-gb-btn unequip" data-toggle-relic="${escapeText(entry.itemId)}">卸下随身铭记（${eqCount}/${maxRel}）</button>`
      : `<button type="button" class="inv-gb-btn" data-toggle-relic="${escapeText(entry.itemId)}">佩带此铭记（${eqCount}/${maxRel}）</button>`;
  } else if(entry.kind === 'consumable' && entry.itemId === 'cookie'){
    actionsHTML = `<button type="button" class="inv-gb-btn" data-use="cookie">食用热饼干（+1 体力）</button>`;
  } else if(entry.kind === 'cozy'){
    actionsHTML = `<button type="button" class="inv-gb-btn" data-use-cozy="${escapeText(entry.itemId)}">自用享用</button><button type="button" class="inv-gb-btn ghost" data-gift-cozy="${escapeText(entry.itemId)}">快捷赠礼 →</button>`;
  } else if(entry.kind !== 'coin'){
    actionsHTML = `<div class="inv-gb-note">随身典藏 · 旅途信物（妥善收存于行囊之中）</div>`;
  }

  return `<div class="inv-gb-stage">${heroArt}</div>
    <div class="inv-gb-cat"><span>${escapeText(entry.categoryLabel)}</span>${statusBadge}${qtyBadge}</div>
    <h3 class="inv-gb-name">${escapeText(entry.name)}</h3>
    <hr class="inv-gb-rule"/>
    ${entry.effectText ? `<div class="inv-gb-eff">${escapeText(entry.effectText)}</div>` : ''}
    <p class="inv-gb-desc">${escapeText(entry.desc)}</p>
    ${entry.lore ? `<p class="inv-gb-lore">${escapeText(entry.lore)}</p>` : ''}
    <div class="inv-gb-actions">${actionsHTML}</div>`;
}

function renderGraphicalInventoryPanel(body, opts){
  const isBabyInv = !!(S && S.ageY < 1);
  const activeFilters = isBabyInv
    ? INV_GB_FILTERS.filter(f => f.id === 'all')
    : INV_GB_FILTERS.filter(f => f.id !== 'coin' || WalletEconomy.isBackpackUnlocked());
  const validFilters = new Set(activeFilters.map(f => f.id));
  if(opts && opts.filter && validFilters.has(opts.filter)){
    _invUiState.filter = opts.filter;
  }
  if(opts && opts.selectKey){
    _invUiState.selectedKey = opts.selectKey;
  }
  if(!validFilters.has(_invUiState.filter)) _invUiState.filter = 'all';

  const allEntries = collectGraphicalInventoryEntries();
  const counts = {
    all: allEntries.length,
    gear: allEntries.filter(e => e.filterGroup === 'gear').length,
    story: allEntries.filter(e => e.filterGroup === 'story').length,
    cozy: allEntries.filter(e => e.filterGroup === 'cozy').length,
    coin: allEntries.filter(e => e.filterGroup === 'coin').length
  };
  const visibleEntries = _invUiState.filter === 'all'
    ? allEntries
    : allEntries.filter(e => e.filterGroup === _invUiState.filter);

  let selectedIdx = -1;
  if(_invUiState.selectedKey && visibleEntries.length){
    selectedIdx = visibleEntries.findIndex(e => e.key === _invUiState.selectedKey || e.itemId === _invUiState.selectedKey);
  }
  if(selectedIdx < 0 && visibleEntries.length){
    selectedIdx = Math.min(Math.max(0, _invUiState.lastIdx || 0), visibleEntries.length - 1);
  }
  const selectedEntry = selectedIdx >= 0 ? visibleEntries[selectedIdx] : null;
  _invUiState.selectedKey = selectedEntry ? selectedEntry.key : null;
  _invUiState.lastIdx = selectedIdx >= 0 ? selectedIdx : 0;

  const filterHTML = activeFilters.map(f => {
    const on = _invUiState.filter === f.id;
    return `<button type="button" class="inv-gb-filter${on ? ' active on' : ''}" data-inv-filter="${f.id}" role="tab" aria-selected="${on ? 'true' : 'false'}"><span>${f.label}</span><small class="inv-gb-filter-cnt">${counts[f.id] || 0}</small></button>`;
  }).join('');

  const emptyHints = isBabyInv ? {
    all: '摇篮旁暂未收置随身物件。'
  } : {
    all: '行囊空空如也。旅途中收入的法器、随身铭记、信物与各地集市茶点都会收整于此。',
    gear: '暂未收执随身法杖或解锁随身铭记。随旅途前行与奇遇后即可在此一键佩装。',
    story: '暂未收入剧情信物或随身消耗品。',
    cozy: '暂未购入茶点或赠礼。可打开舆图前往标有集市商徽的集市或货摊挑选心意物件。',
    coin: '背包里没有硬币。可从左上角的钱包装入。'
  };

  const slotsHTML = visibleEntries.length
    ? visibleEntries.map((entry, idx) => {
        const isSel = idx === selectedIdx;
        const iconHTML = renderItemArtSafe(entry.artKey, {
          size: 58,
          alt: entry.name,
          decorative: true,
          eager: true
        });
        const eqTag = entry.equipped
          ? `<span class="inv-gb-eq">${entry.kind === 'staff' ? '已执' : '已佩'}</span>`
          : '';
        const qtyTag = entry.showQty
          ? `<span class="inv-gb-qty">×${entry.qty}</span>`
          : '';
        const ariaLbl = `${entry.name}${entry.equipped ? '（已佩）' : ''}${entry.showQty ? ` ×${entry.qty}` : ''}`;
        return `<button type="button" class="inv-gb-slot${isSel ? ' selected is-selected' : ''}${entry.equipped ? ' equipped' : ''}" data-inv-key="${escapeText(entry.key)}" data-inv-idx="${idx}" role="option" aria-selected="${isSel ? 'true' : 'false'}" aria-label="${escapeText(ariaLbl)}" data-indie-tip="${escapeText(entry.name)}">${iconHTML}${eqTag}${qtyTag}</button>`;
      }).join('')
    : `<div class="inv-gb-empty">${emptyHints[_invUiState.filter] || emptyHints.all}</div>`;

  body.innerHTML = `<div class="inv-gb-shell" data-inv-filter="${escapeText(_invUiState.filter)}">
    <div class="inv-gb-main">
      <div class="inv-gb-filters" role="tablist" aria-label="背包道具分类">${filterHTML}</div>
      <div class="inv-gb-grid" role="listbox" aria-label="随身道具格网">${slotsHTML}</div>
      <div class="inv-gb-summary">
        <span>随身实录 ${allEntries.length} 项 · 行囊 ${WalletEconomy.slotsUsed()}/${WalletEconomy.SLOT_CAP}</span>
        <span>点击或方向键 ↑↓←→ 切换精鉴</span>
      </div>
    </div>
    <aside class="inv-gb-detail" aria-live="polite">${renderInvDetailCardHTML(selectedEntry, isBabyInv)}</aside>
  </div>`;

  const shell = body.querySelector('.inv-gb-shell');
  const detailEl = shell ? shell.querySelector('.inv-gb-detail') : null;
  const gridEl = shell ? shell.querySelector('.inv-gb-grid') : null;

  function bindDetailActions(entry){
    if(!detailEl || !entry) return;
    detailEl.querySelectorAll('[data-equip-staff]').forEach(btn => {
      btn.onclick = () => {
        equipMainStaff(btn.getAttribute('data-equip-staff'));
      };
    });
    detailEl.querySelectorAll('[data-toggle-relic]').forEach(btn => {
      btn.onclick = () => {
        const rid = btn.getAttribute('data-toggle-relic');
        if(typeof RelicsAndEvents !== 'undefined' && typeof RelicsAndEvents.toggleEquipRelic === 'function'){
          const previousSlots = WalletEconomy.slotsUsed();
          const res = RelicsAndEvents.toggleEquipRelic(rid, { state: S });
          if(res && res.ok){
            notifyWalletSlotsChanged(previousSlots);
            sfx(res.action === 'equipped' ? 'ok' : 'tab_switch');
            toast(res.action === 'equipped'
              ? `已佩带随身铭记：${entry.name}`
              : `已卸下随身铭记：${entry.name}`);
          } else if(res && res.reason === 'max_3'){
            sfx('bad');
          }
          openPanel('inv');
        }
      };
    });
    detailEl.querySelectorAll('[data-use]').forEach(btn => {
      btn.onclick = () => useItem(btn.getAttribute('data-use'));
    });
    detailEl.querySelectorAll('[data-use-cozy]').forEach(btn => {
      btn.onclick = () => {
        const cid = btn.getAttribute('data-use-cozy');
        const rhApi = (typeof window !== 'undefined' && window.RaisingHub) ? window.RaisingHub : null;
        if(rhApi && typeof rhApi.useCozyItem === 'function'){
          rhApi.useCozyItem(cid, S);
          openPanel('inv');
        }
      };
    });
    detailEl.querySelectorAll('[data-gift-cozy]').forEach(btn => {
      btn.onclick = () => {
        const rhApi = (typeof window !== 'undefined' && window.RaisingHub) ? window.RaisingHub : null;
        if(rhApi && typeof rhApi.openShopModal === 'function'){
          show('panel', 0);
          rhApi.openShopModal('gift');
        } else {
          toast('请打开舆图前往标有集市商徽的集市货摊致赠');
        }
      };
    });
  }

  function selectByIdx(nextIdx, optsSel){
    if(!visibleEntries.length || !shell || !detailEl) return;
    const clamped = Math.max(0, Math.min(visibleEntries.length - 1, nextIdx));
    const entry = visibleEntries[clamped];
    if(!entry) return;
    selectedIdx = clamped;
    _invUiState.selectedKey = entry.key;
    _invUiState.lastIdx = clamped;
    const slotBtns = Array.from(shell.querySelectorAll('.inv-gb-slot'));
    slotBtns.forEach((b, i) => {
      const on = i === clamped;
      b.classList.toggle('selected', on);
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    detailEl.innerHTML = renderInvDetailCardHTML(entry);
    bindDetailActions(entry);
    if(optsSel && optsSel.playSfx) sfx('click');
    if(optsSel && optsSel.focus && slotBtns[clamped]){
      try { slotBtns[clamped].focus({ preventScroll: true }); } catch(e){}
      if(typeof slotBtns[clamped].scrollIntoView === 'function'){
        try { slotBtns[clamped].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch(e){}
      }
    }
  }

  if(shell){
    shell.querySelectorAll('[data-inv-filter]').forEach(btn => {
      btn.onclick = () => {
        const nextF = btn.getAttribute('data-inv-filter');
        if(!nextF || nextF === _invUiState.filter) return;
        _invUiState.filter = nextF;
        _invUiState.lastIdx = 0;
        sfx('tab_switch');
        renderGraphicalInventoryPanel(body, { filter: nextF });
      };
    });
    if(gridEl){
      gridEl.onclick = e => {
        const slot = e.target && e.target.closest ? e.target.closest('.inv-gb-slot') : null;
        if(!slot) return;
        const idx = Number(slot.getAttribute('data-inv-idx'));
        if(Number.isFinite(idx)) selectByIdx(idx, { playSfx: true });
      };
    }
    shell._moveInvFocus = (arrowKey) => {
      if(!visibleEntries.length) return false;
      const slotBtns = Array.from(shell.querySelectorAll('.inv-gb-slot'));
      if(!slotBtns.length) return false;
      let cols = 1;
      if(slotBtns.length > 1 && typeof slotBtns[0].getBoundingClientRect === 'function'){
        const r0 = slotBtns[0].getBoundingClientRect();
        if(r0 && r0.width > 0){
          let sameRow = 0;
          for(let i = 0; i < slotBtns.length; i++){
            const ri = slotBtns[i].getBoundingClientRect();
            if(Math.abs(ri.top - r0.top) < 8) sameRow++;
            else break;
          }
          cols = Math.max(1, sameRow);
        } else {
          cols = Math.min(slotBtns.length, 6);
        }
      }
      let nextIdx = selectedIdx;
      if(arrowKey === 'ArrowRight') nextIdx = Math.min(slotBtns.length - 1, selectedIdx + 1);
      else if(arrowKey === 'ArrowLeft') nextIdx = Math.max(0, selectedIdx - 1);
      else if(arrowKey === 'ArrowDown') nextIdx = Math.min(slotBtns.length - 1, selectedIdx + cols);
      else if(arrowKey === 'ArrowUp') nextIdx = Math.max(0, selectedIdx - cols);
      if(nextIdx !== selectedIdx){
        selectByIdx(nextIdx, { playSfx: true, focus: true });
      }
      return true;
    };
  }
  bindDetailActions(selectedEntry);
}

function openPanel(tab, opts){
  closeHudMoreDrawer();
  const panelEl = $('panel');
  const wasHidden = !panelEl || panelEl.classList.contains('hidden');
  show('sys-popup',0);
  show('panel',1);
  if(wasHidden) sfx('modal_open');
  else if(opts && opts.fromTab) sfx('tab_switch');
  const age = Number(S.ageY) || 0;
  const isInfant = age < 1;
  const noArena = !hasSkill('virtual_duel') && S.phase !== 'academy' && S.phase !== 'journey' && S.phase !== 'finale';
  const noCausal = age < 4;
  const hasUnlockedRelic = !!(S && S.relicsUnlocked && Object.keys(S.relicsUnlocked).some(k => S.relicsUnlocked[k]));
  const allTabs=[['status','状态'],['causal','命运暗流'],['relics','铭记','✦ 铭记'],['skills','技能'],['tasks','任务'],['prof','人物'],['inv','背包'],['ach','成就'],['saves','档案'],['settings','设置']];
  const tabs = allTabs.filter(([k])=>{
    if(k === 'causal' && (isInfant || noCausal)) return false;
    if(k === 'relics' && (isInfant || (noCausal && !hasUnlockedRelic))) return false;
    return true;
  });
  tab = tab || 'status';
  if(!tabs.some(([k]) => k === tab)) tab = 'status';
  $('panel-tabs').innerHTML = tabs.map(([k,n,metaLabel])=>`<button class="ptab${tab===k?' on':''}" data-t="${k}"${metaLabel?` data-tab-label="${metaLabel}"`:''}>${n}</button>`).join('');
  $('panel-tabs').onclick=e=>{
    const btn=e.target.closest('[data-t]');
    const t=btn?btn.dataset.t:e.target.dataset.t;
    if(t) openPanel(t, { fromTab: true });
  };
  const body=$('panel-body');
  if(body && body.classList) body.classList.toggle('is-settings-tab', tab==='settings');
  if(body && body.parentElement && body.parentElement.classList && body.parentElement.classList.contains('modal-scroll')){
    body.parentElement.classList.toggle('is-settings-scroll', tab==='settings');
  }
  if(tab==='status'){
    const statsJumpBtn = isInfant ? '' : `<button type="button" class="sc-jump-stats-btn" data-open-stats-overlay="1">查看养成四维星象盘 →</button>`;
    body.innerHTML= statusPanelHTML() + `<div class="sc-foot-note">
      ${statsJumpBtn}
      <span class="sc-foot-picks">「勇者之赐」已用 ${S.picksDone.length}/7 次</span>
    </div>`;
    ensureStatusPanelDelegation(body);
    const scImg = body.querySelector('.sc-portrait-img');
    if(scImg){
      scImg.onerror = ()=>{
        const failedSrc = scImg.getAttribute('src') || '';
        if(failedSrc) FAILED_PORTRAIT_URLS.add(failedSrc);
        const fb = resolvePortraitFallback('sylvia', 'normal');
        if(fb && fb !== failedSrc){ scImg.onerror = null; scImg.src = fb; }
        else if(scImg.parentElement){ scImg.remove(); }
      };
    }
  } else if(tab==='causal'){
    body.innerHTML = (typeof BranchingDirector !== 'undefined' && BranchingDirector.renderCausalPanelHTML)
      ? BranchingDirector.renderCausalPanelHTML(S)
      : '<p style="color:#526078">命运暗流尚未启封。</p>';
  } else if(tab==='relics'){
    if(typeof RelicsAndEvents !== 'undefined' && RelicsAndEvents.renderRelicsPanelHTML){
      body.innerHTML = RelicsAndEvents.renderRelicsPanelHTML(S);
      if(RelicsAndEvents.bindRelicsContainerEvents){
        RelicsAndEvents.bindRelicsContainerEvents(body, { state: S, onChanged: ()=>openPanel('relics') });
      }
    } else {
      body.innerHTML = '<p style="color:#526078">随身铭记尚未启封。</p>';
    }
  } else if(tab==='skills'){
    const cnNames={ice_crystal:'冰晶术',virtual_duel:'虚拟决斗',ice_sense:'寒息感知',water_veil:'水之帷幕',quiet_mind:'静心',baby_talk:'天籁初声',mana_sip:'魔力小啜',silk_thread:'千缕银丝',ice_palace:'冰晶宫殿',multi_cast:'二重咏唱',frost_armor:'霜铠',deep_read:'深读',mirror_ice:'镜冰',wind_step_s:'残影步（简）',heal_touch:'温手',mana_cycle:'魔战循环',domain_frost:'霜域',perfect_cast:'无咏唱具现',fate_eye:'因果薄片',sword_mana:'魔剑同化',memory_link:'记忆连丝',zero_field:'绝对零度逼近',temp_sense:'温度感知',wind_afterimage:'风行残像',mana_calc:'魔力精算',root_ice:'生根之冰',noble_bearing:'公爵气度',lullaby:'摇篮曲',etiquette:'贵族仪态',water_ball:'水球术',basic_guard:'基本防御架',theory_note:'理论笔记',water_veil_s:'水膜',ice_sphere:'完美冰球',root_step:'生根步',soft_cut:'送刀',frost_edge:'覆冰锋',instant_ice:'隔空凝冰',stealth_edge:'覆水无痕'};
    const fallbackDescs = {
      root_step: '生根步：沉腰稳步、在滑冰与泥地也能稳住身位并蓄势反击。',
      frost_edge: '覆冰锋：以极薄霜膜覆于剑刃之上，提升挥斩锐度与破招威力。',
      instant_ice: '隔空凝冰：隔空直接于空中凝结冰锥，打断敌方吟唱与远距控场。',
      soft_cut: '送刀：不用蛮力的灵巧剑势，低消耗斩击并附带少量冰水魔力。',
      stealth_edge: '覆水无痕：以薄水膜隐去锋芒与破风声，令剑势难以预判并提升暴击威力。',
      etiquette: '贵族礼仪与仪态修养，交涉与正式场合检定小幅提升。',
      basic_guard: '稳固木剑与铁剑的基础防御架势，物理抗性小幅提升。',
      theory_note: '系统梳理梅林三大定律与魔导阻率，学习与课程收益提升 10%。',
      water_veil_s: '快速凝结薄层水膜护身，可短时抵挡低阶冲击。',
      ice_sphere: '精准控制球形凝冰与冰墙生根，冰系塑形稳定性提升。',
    };
    const courseSkills = {};
    Object.values(COURSES || {}).forEach(c => {
      if(c && c.skill && c.skill.id) courseSkills[c.skill.id] = c.skill;
    });
    const skillsArr = Array.isArray(S.skills) ? S.skills : [];
    const skillRows = !skillsArr.length
      ? '<p style="color:#526078">尚未获得特殊技能。</p>'
      : `<div class="p-skill-grid">${skillsArr.map(id=>{
          const p = ALL_PICKS[id]
            || MAGIC_SKILLS[id]
            || Object.values(DUEL_REWARDS).find(x=>x.id===id)
            || courseSkills[id]
            || (typeof COMBAT_SKILLS !== 'undefined' && COMBAT_SKILLS[id])
            || {name:id, desc:''};
          const displayName = cnNames[id] || p.name || id;
          const desc = fallbackDescs[id] || p.desc || (courseSkills[id] && courseSkills[id].desc) || '已领悟的专属技艺，可在实战与日常中灵活施展。';
          return `<div class="p-skill"><div class="sk-name">${escapeText(displayName)}</div><div class="sk-desc">${escapeText(desc)}</div></div>`;
        }).join('')}</div>`;
    const arenaBtnHTML = (isInfant || noArena) ? '' : '<button type="button" class="tbtn ghost" id="btn-panel-arena">步入战术演武场</button>';
    body.innerHTML = skillRows
      + `<div class="p-skill-actions">${hasSkill('virtual_duel') ? '<button type="button" class="tbtn" id="btn-duel">进入虚拟决斗（梦境）</button>' : ''}${arenaBtnHTML}</div>`;
    const b=$('btn-duel'); if(b) b.onclick=()=>{ show('panel',0); openDuelMenu(); };
    const ba=$('btn-panel-arena'); if(ba) ba.onclick=()=>{ show('panel',0); if(typeof openArenaHub==='function') openArenaHub({fromTitle:false}); };
  } else if(tab==='tasks'){
    // 未接取/未完成且未解锁的任务不显示具体内容（防剧透）
    const known = TASKS.filter(t=>{
      const st=S.tasks[t.id];
      if(st?.done) return true;
      if(st && (st.prog||0)>0) return true;
      // revealed when relevant flag/phase
      if(t.id==='first_word' && S.ageY===0) return true;
      if(t.id==='mana_sense' && S.ageY>=3) return true;
      if(t.id==='first_friend' && S.phase==='academy') return true;
      if(t.id==='ice_hits' && flag('met_aino')) return true;
      if(t.id==='taste_foreign' && flag('met_ajun')) return true;
      if(t.id==='clock_tower' && LOCS.clocktower.unlock) return true;
      if(t.id==='market_walk' && LOCS.market.unlock) return true;
      if(t.id==='lost_child' && flag('met_huke')) return true;
      if(t.id==='plant_tree' && flag('ch_tree')) return true;
      if(t.id==='survive_night' && (S.phase==='journey'||S.phase==='finale')) return true;
      return false;
    });
    if(!known.length) body.innerHTML='<p style="color:#526078">尚无进行中的任务。随着年龄与行程推进会解锁。</p>';
    else body.innerHTML = known.map(t=>{
      const st=S.tasks[t.id]||{};
      return `<div class="p-task${st.done?' done':''}"><b>${st.done?'[已完成]':'[进行中]'} ${t.name}</b><br>${t.desc}<br><span style="color:#526078">奖励：经验×${t.exp}${t.max?` · 进度 ${st.prog||0}/${t.max}`:''}</span></div>`;
    }).join('');
  } else if(tab==='prof'){
    const ids = Object.keys(S.know).concat(Object.keys(S.love)).filter((v,i,a)=>a.indexOf(v)===i);
    if(!ids.length) body.innerHTML='<p style="color:#526078">人物名录尚空。多与身旁角色交谈吧。</p>';
    else {
      const profCards = ids.map(id=>{
        const c=CHARS[id]||{short:id,name:id}; const k=clamp(Math.round(S.know[id]||0),0,100);
        const rawL=Number(S.love[id]||0);
        const l=clamp(rawL>5 ? Math.round(rawL/20) : Math.round(rawL), 0, 5);
        const hearts='♥'.repeat(l)+'♡'.repeat(5-l);
        const pf = resolvePortrait(id, 'normal') || PORTRAIT_FILES[`${id}_normal`];
        const fbChar = (c.short || c.name || id || '◇').slice(0,1);
        const rolePrefix = c.role ? `${escapeText(c.role)} · ` : '';
        return `<div class="p-prof"><div class="av" data-prof-char="${id}">${pf?`<img src="${pf}" alt="${escapeText(c.short||id)}"/>`:`<span class="av-monogram">${escapeText(fbChar)}</span>`}</div>
          <div class="info"><div class="nm">${escapeText(c.name||c.short)}</div>
          <div class="meta">${rolePrefix}了解度 ${k}%</div>
          <div class="hearts" aria-label="好感度 ${l} / 5"><span class="hearts-lbl">好感</span> ${hearts}</div>
          <div class="know-bar"><i style="width:${k}%"></i></div></div></div>`;
      }).join('');
      body.innerHTML = `<div class="p-prof-grid">${profCards}</div>`;
      body.querySelectorAll('.p-prof .av img').forEach(img=>{
        const av = img.parentElement;
        const cid = av && av.getAttribute('data-prof-char');
        if(!cid) return;
        const c = CHARS[cid] || {short:cid};
        const fbChar = (c.short || c.name || cid || '◇').slice(0,1);
        img.onerror = ()=>{
          const failedSrc = img.getAttribute('src') || '';
          if(failedSrc) FAILED_PORTRAIT_URLS.add(failedSrc);
          const fb = resolvePortraitFallback(cid, 'normal');
          if(fb && fb !== failedSrc && !FAILED_PORTRAIT_URLS.has(fb)){
            img.onerror = ()=>{
              FAILED_PORTRAIT_URLS.add(fb);
              av.innerHTML = `<span class="av-monogram">${escapeText(fbChar)}</span>`;
            };
            img.src = fb;
          } else {
            av.innerHTML = `<span class="av-monogram">${escapeText(fbChar)}</span>`;
          }
        };
      });
    }
  } else if(tab==='inv'){
    renderGraphicalInventoryPanel(body, opts);
  } else if(tab==='ach'){
    const unlocked = ACH.filter(a=>S.ach[a.id]);
    const lockedN = ACH.length - unlocked.length;
    body.innerHTML = (unlocked.length? unlocked.map(a=>`<div class="p-ach">✦ <b>${a.name}</b><br>${a.desc}<br><span style="color:#526078">奖励：${a.reward}</span></div>`).join('') : '<p style="color:#526078">尚未解锁成就。</p>')
      + (lockedN? `<p style="margin-top:12px;color:#526078;font-size:12px">还有 ${lockedN} 个隐藏成就未解锁</p>` : '');
  } else if(tab==='saves'){
    let slotCards = '';
    if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.getSlotList === 'function'){
      const list = window.VNUx.getSlotList().filter(sl => sl && !sl.isAuto);
      slotCards = list.map(sl => {
        const filled = !sl.empty;
        const m = sl.meta || {};
        const line1 = filled ? `${escapeText(m.name || '希尔维亚')} · ${escapeText(m.ageStr || '')}${m.lv ? ' · Lv.' + m.lv : ''}` : '';
        const line2 = filled ? [m.phaseName, m.locName].filter(Boolean).map(escapeText).join(' · ') : '';
        const line3 = filled && m.chapterTitle ? `<br><span style="color:#526078">${escapeText(m.chapterTitle)}</span>` : '';
        return `
          <div class="save-slot-card${filled ? ' filled' : ''}">
            <div class="ssc-head">
              <span>手记槽位 0${sl.slotId}</span>
              <small style="color:#526078;font-weight:400">${filled ? escapeText(m.savedAt || formatSlotTime(sl.ts)) : '空置'}</small>
            </div>
            <div class="ssc-meta">${filled ? `${line1}${line2 ? '<br>' + line2 : ''}${line3}` : '可将当前旅途进度保存至此槽位，随时分支重返。'}</div>
            <div class="ssc-btns">
              <button type="button" class="tbtn" style="min-width:0;padding:5px 12px;font-size:12px" data-slot-save="${sl.slotId}">${filled ? '覆盖' : '存档'}</button>
              <button type="button" class="tbtn ghost" style="min-width:0;padding:5px 12px;font-size:12px" data-slot-load="${sl.slotId}" ${filled ? '' : 'disabled'}>读档</button>
              ${filled ? `<button type="button" class="tbtn ghost" style="min-width:0;padding:5px 10px;font-size:12px" data-slot-del="${sl.slotId}">清空</button>` : ''}
            </div>
          </div>
        `;
      }).join('');
    } else {
      const slots = loadManualSlots();
      slotCards = [1, 2, 3, 4, 5, 6].map(id => {
        const s = slots[String(id)] || slots[id];
        const filled = !!(s && (s.state || s.data));
        const m = (s && s.meta) || {};
        const label = m.name ? `${m.name} · ${m.ageStr || ''}` : (s && s.label ? s.label : '希尔维亚');
        const sub = m.locName ? [m.phaseName, m.locName].filter(Boolean).join(' · ') : [s && s.date, s && s.loc].filter(Boolean).join(' · ');
        return `
          <div class="save-slot-card${filled ? ' filled' : ''}">
            <div class="ssc-head">
              <span>手记槽位 0${id}</span>
              <small style="color:#526078;font-weight:400">${filled ? escapeText(m.savedAt || formatSlotTime(s.ts)) : '空置'}</small>
            </div>
            <div class="ssc-meta">${filled ? `${escapeText(label)}${sub ? '<br>' + escapeText(sub) : ''}` : '可将当前旅途进度保存至此槽位，随时分支重返。'}</div>
            <div class="ssc-btns">
              <button type="button" class="tbtn" style="min-width:0;padding:5px 12px;font-size:12px" data-slot-save="${id}">存档</button>
              <button type="button" class="tbtn ghost" style="min-width:0;padding:5px 12px;font-size:12px" data-slot-load="${id}" ${filled ? '' : 'disabled'}>读档</button>
              ${filled ? `<button type="button" class="tbtn ghost" style="min-width:0;padding:5px 10px;font-size:12px" data-slot-del="${id}">清空</button>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }
    const chaps = getUnlockedChaptersList();
    const chapRows = chaps.map(ch => `
      <div class="chapter-replay-row">
        <div>
          <div class="crr-vol">${escapeText(ch.vol || '主线幕间')}</div>
          <div class="crr-title">${escapeText(ch.t || ch.title || ch.id)}</div>
        </div>
        <button type="button" class="tbtn ghost" style="min-width:0;padding:5px 14px;font-size:12px" data-replay-scene="${ch.id}">重温章节</button>
      </div>
    `).join('');
    body.innerHTML = `
      <h4 style="margin:0 0 10px;color:var(--prussian, #1C4CB8);font-size:14px">手动档案槽位（6 槽位互通）</h4>
      <div class="save-slots-grid">${slotCards}</div>
      <h4 style="margin:18px 0 8px;color:var(--prussian, #1C4CB8);font-size:14px">已历章节重温</h4>
      <p style="font-size:12px;color:#526078;margin-bottom:6px">仅开放已解锁经历的篇章（避免剧透未见章节）。建议重温前先存入上方手动槽位。</p>
      <div class="chapter-replay-list">${chapRows || '<p style="color:#526078">尚无已完成的篇章。</p>'}</div>
    `;
    body.querySelectorAll('[data-slot-save]').forEach(b => { b.onclick = ()=> saveToManualSlot(b.getAttribute('data-slot-save')); });
    body.querySelectorAll('[data-slot-load]').forEach(b => { b.onclick = ()=> loadFromManualSlot(b.getAttribute('data-slot-load')); });
    body.querySelectorAll('[data-slot-del]').forEach(b => { b.onclick = ()=> deleteManualSlot(b.getAttribute('data-slot-del')); });
    body.querySelectorAll('[data-replay-scene]').forEach(b => {
      b.onclick = ()=>{
        const scId = b.getAttribute('data-replay-scene');
        if(!scId || !SCENES[scId]) return;
        show('panel', 0);
        runScene(scId);
      };
    });
  } else if(tab==='settings'){
    const cur = getSettings();
    const bgmPct = Math.round(bgmVolume * 100);
    const sfxPct = Math.round(sfxVolume * 100);
    const liveVoiceVol = (typeof window !== 'undefined' && window.VoiceEngine && typeof window.VoiceEngine.getVolume === 'function')
      ? window.VoiceEngine.getVolume()
      : (Number.isFinite(Number(cur.voiceVol)) ? Number(cur.voiceVol) : 0.90);
    const voicePct = Math.round(Math.max(0, Math.min(1, liveVoiceVol)) * 100);
    const brightVal = Number.isFinite(Number(cur.bright)) ? Number(cur.bright) : 1;
    const brightPct = Math.round(brightVal * 100);
    const assistMode = getCombatRingAssistMode();
    const assistLabel = COMBAT_RING_ASSIST_LABELS[assistMode] || '标准';
    const casualOn = getCombatCasualMode();
    const autoEndOn = getCombatAutoEndTurn();
    const raisingAnim = window.RaisingPixelAnim;
    const raisingAnimOn = raisingAnim?.isEnabled() ?? false;
    const segBtnStyle = (active, withDivider) =>
      `flex:1;padding:5px 10px;border:none;${withDivider ? 'border-left:1px solid rgba(27,35,51,0.14);' : ''}border-radius:0;cursor:pointer;font-size:12.5px;transition:background .15s,color .15s;background:${active ? 'rgba(22,88,235,0.10)' : 'transparent'};color:${active ? '#1658eb' : '#526078'};font-weight:${active ? '700' : '500'};`;
    const toggleBtnStyle = (on, radius = 2) =>
      `padding:4px 12px;border-radius:${radius}px;cursor:pointer;font-size:12.5px;font-weight:600;border:1px solid ${on ? '#0e2b78' : 'rgba(27,35,51,0.20)'};background:${on ? '#1658eb' : 'transparent'};color:${on ? '#fafbfd' : '#323d52'};transition:background .15s,color .15s,border-color .15s;`;
    body.innerHTML = `<div class="p-stat panel-settings-pane">
      <div class="set-sliders-grid">
        <div class="set-slider-item">
          <div class="set-row-head"><b>BGM 音量</b><span id="set-bgm-val" class="set-val">${bgmPct}%</span></div>
          <input type="range" id="set-bgm" min="0" max="100" value="${bgmPct}" style="width:100%">
        </div>
        <div class="set-slider-item">
          <div class="set-row-head"><b>音效音量 (SFX)</b><span id="set-sfx-val" class="set-val">${sfxPct}%</span></div>
          <input type="range" id="set-sfx" min="0" max="100" value="${sfxPct}" style="width:100%">
        </div>
        <div class="set-slider-item">
          <div class="set-row-head"><b>角色语音音量</b><span id="set-voice-val" class="set-val">${voicePct}%</span></div>
          <input type="range" id="set-voice" min="0" max="100" value="${voicePct}" style="width:100%">
        </div>
        <div class="set-slider-item">
          <div class="set-row-head"><b>背景明度</b><span id="set-bright-val" class="set-val">${brightPct}%</span></div>
          <input type="range" id="set-bright" min="50" max="150" value="${brightPct}" style="width:100%">
          <div class="set-hint">100% 为默认明度，调节不影响配乐与语音</div>
        </div>
      </div>
      <div class="set-toggle-item">
        <div class="set-row-head"><b id="set-raising-anim-label">养成过场动画</b><button type="button" id="set-raising-anim" aria-labelledby="set-raising-anim-label" aria-pressed="${raisingAnimOn}" style="${toggleBtnStyle(raisingAnimOn, 0)}"${raisingAnim ? '' : ' disabled'}>${raisingAnimOn ? '已开启' : '已关闭'}</button></div>
      </div>
      ${window.VNUx?.skipUnreadSettingHTML('set-toggle-item') || ''}
      <div class="set-combat-section">
        <div class="set-combat-ring-block">
          <div class="set-row-head"><b>精准施放与格挡护手</b><span id="set-ring-assist-val" class="set-val">${assistLabel}</span></div>
          <div id="set-ring-assist-seg" role="group" aria-label="精准施放与格挡护手" style="display:flex;padding:0;border:1px solid rgba(27,35,51,0.16);border-radius:2px;overflow:hidden">
            <button type="button" class="set-seg-btn${assistMode==='standard'?' active':''}" data-set-ring-assist="standard" aria-pressed="${assistMode==='standard'?'true':'false'}" style="${segBtnStyle(assistMode==='standard', false)}">标准</button>
            <button type="button" class="set-seg-btn${assistMode==='relaxed'?' active':''}" data-set-ring-assist="relaxed" aria-pressed="${assistMode==='relaxed'?'true':'false'}" style="${segBtnStyle(assistMode==='relaxed', true)}">宽松</button>
            <button type="button" class="set-seg-btn${assistMode==='off'?' active':''}" data-set-ring-assist="off" aria-pressed="${assistMode==='off'?'true':'false'}" style="${segBtnStyle(assistMode==='off', true)}">自动</button>
          </div>
          <div class="set-hint">标准为常规缩圈节奏，宽松放宽判定窗口，自动跳过缩圈直接按 GOOD 结算</div>
        </div>
        <div class="set-toggles-grid">
          <div class="set-toggle-item">
            <div class="set-row-head set-row-casual"><b>休闲模式</b><button type="button" id="set-casual-toggle" class="${casualOn?'on':''}" aria-pressed="${casualOn?'true':'false'}" data-indie-tip="开启后战斗难度大幅下降，适合想要轻松享受剧情的休闲玩家" style="${toggleBtnStyle(casualOn)}">${casualOn ? '已开启 · 休闲剧情' : '已关闭 · 标准挑战'}</button></div>
            <div id="set-casual-desc" class="set-hint">开启后战斗难度大幅下降，轻松享受剧情</div>
          </div>
          <div class="set-toggle-item">
            <div class="set-row-head set-row-auto-end"><b>自动结束回合</b><button type="button" id="set-auto-end-toggle" class="${autoEndOn?'on':''}" aria-pressed="${autoEndOn?'true':'false'}" data-indie-tip="无可用行动后自动切敌回合；关闭后可手动按 X 或点击结束回合" style="${toggleBtnStyle(autoEndOn)}">${autoEndOn ? '已开启 · 自动' : '已关闭 · 手动'}</button></div>
            <div id="set-auto-end-desc" class="set-hint">无可用行动后自动切敌回合</div>
          </div>
        </div>
      </div>
    </div>
    <button class="tbtn" id="set-reset">全部恢复默认</button>`;
    // 同步绑定事件，杜绝刚打开弹窗时立即交互漏绑
    const bm=$('set-bgm'); if(bm) bm.oninput=()=>{ setSetting('bgm', bm.value/100); };
    const sx=$('set-sfx'); if(sx) sx.oninput=()=>{ setSetting('sfx', sx.value/100); };
    const vc=$('set-voice'); if(vc) vc.oninput=()=>{ setSetting('voiceVol', vc.value/100); };
    const br=$('set-bright'); if(br) br.oninput=()=>{ setSetting('bright', br.value/100); };
    body.querySelectorAll('[data-set-ring-assist]').forEach(btn => {
      btn.onclick = ()=>{
        const mode = btn.getAttribute('data-set-ring-assist');
        sfx('tab_switch');
        setCombatRingAssistMode(mode, { source: 'game-panel' });
      };
    });
    const csBtn=$('set-casual-toggle');
    if(csBtn) csBtn.onclick=()=>{
      sfx('tab_switch');
      setCombatCasualMode(!getCombatCasualMode(), { source: 'game-panel' });
    };
    const aeBtn=$('set-auto-end-toggle');
    if(aeBtn) aeBtn.onclick=()=>{
      sfx('tab_switch');
      setCombatAutoEndTurn(!getCombatAutoEndTurn(), { source: 'game-panel' });
    };
    const animBtn=$('set-raising-anim');
    if(animBtn && raisingAnim) animBtn.onclick=()=>{
      sfx('tab_switch');
      raisingAnim.setEnabled(!raisingAnim.isEnabled());
      const on = raisingAnim.isEnabled();
      animBtn.setAttribute('aria-pressed', String(on));
      animBtn.style.cssText = toggleBtnStyle(on, 0);
      animBtn.textContent = on ? '已开启' : '已关闭';
    };
    const rs=$('set-reset'); if(rs) rs.onclick=()=>{ resetSettings(); openPanel('settings'); toast('已恢复默认设置'); };
  }
  window.VNUx?.syncSkipUnreadSetting?.();
  const scrollWrap = body && body.parentElement;
  if(scrollWrap && scrollWrap.classList && scrollWrap.classList.contains('modal-scroll')){
    const syncScrollFade = ()=>{
      const more = (scrollWrap.scrollHeight - scrollWrap.scrollTop - scrollWrap.clientHeight) > 8;
      scrollWrap.classList.toggle('has-scroll-more', more);
    };
    scrollWrap.scrollTop = 0;
    scrollWrap.onscroll = syncScrollFade;
    syncScrollFade();
    if(typeof requestAnimationFrame === 'function') requestAnimationFrame(syncScrollFade);
  }
}

// ========== 战斗体验偏好（精准施放与格挡护手 / 休闲模式 / 自动结束回合，全站四端实时联动） ==========
const COMBAT_RING_ASSIST_KEY = 'combat_ring_assist_mode';
const COMBAT_CASUAL_MODE_KEY = 'combat_casual_mode';
const COMBAT_AUTO_END_KEY = 'combat_auto_end_turn';
const COMBAT_RING_ASSIST_LABELS = { standard: '标准', relaxed: '宽松', off: '自动' };
let _combatPrefsEventSeen = false;
let _inCombatAutoEndSync = false;

function normalizeCombatRingAssist(v){
  const s = String(v == null ? '' : v).trim().toLowerCase();
  return (s === 'relaxed' || s === 'off') ? s : 'standard';
}
function normalizeCombatCasualMode(v){
  if(typeof v === 'boolean') return v;
  if(typeof v === 'string'){
    const s = v.trim().toLowerCase();
    return s === 'true' || s === '1' || s === 'on';
  }
  return !!v;
}
function normalizeCombatAutoEndTurn(v){
  if(v === undefined || v === null || v === '') return true;
  if(typeof v === 'boolean') return v;
  if(typeof v === 'string'){
    const s = v.trim().toLowerCase();
    if(s === '' || s === 'true' || s === '1' || s === 'on') return true;
    if(s === 'false' || s === '0' || s === 'off') return false;
    return true;
  }
  return Boolean(v);
}
function getCombatRingAssistMode(){
  try {
    if(typeof window !== 'undefined' && window.CombatTimingRing && typeof window.CombatTimingRing.getAssistMode === 'function'){
      return normalizeCombatRingAssist(window.CombatTimingRing.getAssistMode());
    }
  } catch(e){}
  try {
    const raw = localStorage.getItem(COMBAT_RING_ASSIST_KEY);
    if(raw !== null && raw !== '') return normalizeCombatRingAssist(raw);
  } catch(e){}
  return 'standard';
}
function getCombatCasualMode(){
  try {
    if(typeof window !== 'undefined' && window.CombatTimingRing && typeof window.CombatTimingRing.isCasualMode === 'function'){
      return !!window.CombatTimingRing.isCasualMode();
    }
  } catch(e){}
  try {
    const raw = localStorage.getItem(COMBAT_CASUAL_MODE_KEY);
    if(raw !== null && raw !== '') return normalizeCombatCasualMode(raw);
  } catch(e){}
  return false;
}
function getCombatAutoEndTurn(){
  try {
    if(typeof window !== 'undefined' && window.CombatEngine){
      if(typeof window.CombatEngine.isAutoEndTurn === 'function') return normalizeCombatAutoEndTurn(window.CombatEngine.isAutoEndTurn());
      if(typeof window.CombatEngine.getAutoEndTurn === 'function') return normalizeCombatAutoEndTurn(window.CombatEngine.getAutoEndTurn());
    }
  } catch(e){}
  try {
    if(typeof window !== 'undefined' && window.CombatTimingRing){
      if(typeof window.CombatTimingRing.isAutoEndTurn === 'function') return normalizeCombatAutoEndTurn(window.CombatTimingRing.isAutoEndTurn());
      if(typeof window.CombatTimingRing.getAutoEndTurn === 'function') return normalizeCombatAutoEndTurn(window.CombatTimingRing.getAutoEndTurn());
    }
  } catch(e){}
  try {
    const raw = localStorage.getItem(COMBAT_AUTO_END_KEY);
    if(raw !== null && raw !== '') return normalizeCombatAutoEndTurn(raw);
  } catch(e){}
  return true;
}
function syncCombatPrefsTargets(assistMode, casualMode, autoEndTurn, source){
  if(typeof autoEndTurn === 'string' && source === undefined){
    source = autoEndTurn;
    autoEndTurn = getCombatAutoEndTurn();
  } else if(autoEndTurn === undefined){
    autoEndTurn = getCombatAutoEndTurn();
  }
  const autoEnd = normalizeCombatAutoEndTurn(autoEndTurn);
  try {
    localStorage.setItem(COMBAT_RING_ASSIST_KEY, assistMode);
    localStorage.setItem(COMBAT_CASUAL_MODE_KEY, casualMode ? 'true' : 'false');
    localStorage.setItem(COMBAT_AUTO_END_KEY, autoEnd ? 'true' : 'false');
    const raw = JSON.parse(localStorage.getItem(VN_PREFS_KEY) || '{}');
    if(raw && typeof raw === 'object'){
      raw.combatRingAssist = assistMode;
      raw.combatCasualMode = !!casualMode;
      raw.combatAutoEndTurn = autoEnd;
      localStorage.setItem(VN_PREFS_KEY, JSON.stringify(raw));
    }
  } catch(e){}
  try {
    if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.syncExternalAudioPrefs === 'function'){
      window.VNUx.syncExternalAudioPrefs({ combatRingAssist: assistMode, combatCasualMode: !!casualMode, combatAutoEndTurn: autoEnd });
    }
    if(typeof window !== 'undefined' && window.TitleDirector && typeof window.TitleDirector.syncSettingsDOM === 'function'){
      window.TitleDirector.syncSettingsDOM();
    }
  } catch(e){}
  if(!_combatPrefsEventSeen){
    try {
      if(typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function'){
        window.dispatchEvent(new CustomEvent('combat:prefschange', {
          detail: {
            assistMode,
            ringAssistMode: assistMode,
            combatRingAssist: assistMode,
            casualMode: !!casualMode,
            combatCasualMode: !!casualMode,
            autoEndTurn: autoEnd,
            combatAutoEndTurn: autoEnd,
            source: source || 'game-settings'
          }
        }));
      }
    } catch(e){}
  }
}
function setCombatRingAssistMode(mode, opts){
  const norm = normalizeCombatRingAssist(mode);
  const casualNow = getCombatCasualMode();
  const autoEndNow = getCombatAutoEndTurn();
  _combatPrefsEventSeen = false;
  try { localStorage.setItem(COMBAT_RING_ASSIST_KEY, norm); } catch(e){}
  try {
    if(typeof window !== 'undefined' && window.CombatTimingRing && typeof window.CombatTimingRing.setAssistMode === 'function'){
      window.CombatTimingRing.setAssistMode(norm);
    }
  } catch(e){}
  syncCombatPrefsTargets(norm, casualNow, autoEndNow, (opts && opts.source) || 'game-settings');
  syncSettingsPanelCombatDOM();
  return norm;
}
function setCombatCasualMode(on, opts){
  const next = normalizeCombatCasualMode(on);
  const assistNow = getCombatRingAssistMode();
  const autoEndNow = getCombatAutoEndTurn();
  _combatPrefsEventSeen = false;
  try { localStorage.setItem(COMBAT_CASUAL_MODE_KEY, next ? 'true' : 'false'); } catch(e){}
  try {
    if(typeof window !== 'undefined' && window.CombatTimingRing && typeof window.CombatTimingRing.setCasualMode === 'function'){
      window.CombatTimingRing.setCasualMode(next);
    }
  } catch(e){}
  syncCombatPrefsTargets(assistNow, next, autoEndNow, (opts && opts.source) || 'game-settings');
  syncSettingsPanelCombatDOM();
  return next;
}
function setCombatAutoEndTurn(val, opts){
  const next = normalizeCombatAutoEndTurn(val);
  if(_inCombatAutoEndSync) return next;
  _inCombatAutoEndSync = true;
  const assistNow = getCombatRingAssistMode();
  const casualNow = getCombatCasualMode();
  _combatPrefsEventSeen = false;
  try {
    try { localStorage.setItem(COMBAT_AUTO_END_KEY, next ? 'true' : 'false'); } catch(e){}
    try {
      if(typeof window !== 'undefined' && window.CombatEngine && typeof window.CombatEngine.setAutoEndTurn === 'function'){
        window.CombatEngine.setAutoEndTurn(next);
      }
    } catch(e){}
    try {
      if(typeof window !== 'undefined' && window.CombatTimingRing && typeof window.CombatTimingRing.setAutoEndTurn === 'function'){
        window.CombatTimingRing.setAutoEndTurn(next);
      }
    } catch(e){}
    try {
      if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.setPref === 'function' && !(opts && opts.fromVnUx)){
        const curVn = typeof window.VNUx.getPrefs === 'function' ? window.VNUx.getPrefs() : null;
        if(!curVn || curVn.combatAutoEndTurn !== next){
          window.VNUx.setPref('combatAutoEndTurn', next);
        }
      }
    } catch(e){}
    syncCombatPrefsTargets(assistNow, casualNow, next, (opts && opts.source) || 'game-settings');
    syncSettingsPanelCombatDOM();
  } finally {
    _inCombatAutoEndSync = false;
  }
  return next;
}
function syncSettingsPanelCombatDOM(){
  const panelEl = $('panel');
  if(!panelEl || panelEl.classList.contains('hidden')) return;
  const assistMode = getCombatRingAssistMode();
  const casualOn = getCombatCasualMode();
  const autoEndOn = getCombatAutoEndTurn();
  const valEl = $('set-ring-assist-val');
  if(valEl) valEl.textContent = COMBAT_RING_ASSIST_LABELS[assistMode] || '标准';
  panelEl.querySelectorAll('[data-set-ring-assist]').forEach(btn => {
    const active = btn.getAttribute('data-set-ring-assist') === assistMode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.style.background = active ? 'rgba(22,88,235,0.10)' : 'transparent';
    btn.style.color = active ? '#1658eb' : '#526078';
    btn.style.fontWeight = active ? '700' : '500';
  });
  const casualBtn = $('set-casual-toggle');
  if(casualBtn){
    casualBtn.classList.toggle('on', casualOn);
    casualBtn.setAttribute('aria-pressed', casualOn ? 'true' : 'false');
    casualBtn.textContent = casualOn ? '已开启 · 休闲剧情' : '已关闭 · 标准挑战';
    casualBtn.style.background = casualOn ? '#1658eb' : 'transparent';
    casualBtn.style.color = casualOn ? '#fafbfd' : '#323d52';
    casualBtn.style.borderColor = casualOn ? '#0e2b78' : 'rgba(27,35,51,0.20)';
  }
  const autoEndBtn = $('set-auto-end-toggle');
  if(autoEndBtn){
    autoEndBtn.classList.toggle('on', autoEndOn);
    autoEndBtn.setAttribute('aria-pressed', autoEndOn ? 'true' : 'false');
    autoEndBtn.textContent = autoEndOn ? '已开启 · 自动' : '已关闭 · 手动';
    autoEndBtn.style.background = autoEndOn ? '#1658eb' : 'transparent';
    autoEndBtn.style.color = autoEndOn ? '#fafbfd' : '#323d52';
    autoEndBtn.style.borderColor = autoEndOn ? '#0e2b78' : 'rgba(27,35,51,0.20)';
  }
}
if(typeof window !== 'undefined' && typeof window.addEventListener === 'function'){
  window.addEventListener('combat:prefschange', (ev)=>{
    _combatPrefsEventSeen = true;
    try {
      const d = ev && ev.detail && typeof ev.detail === 'object' ? ev.detail : null;
      if(d){
        const rawAuto = d.autoEndTurn !== undefined ? d.autoEndTurn : d.combatAutoEndTurn;
        if(rawAuto !== undefined && rawAuto !== null && rawAuto !== ''){
          const nextAuto = normalizeCombatAutoEndTurn(rawAuto);
          try { localStorage.setItem(COMBAT_AUTO_END_KEY, nextAuto ? 'true' : 'false'); } catch(e){}
        }
      }
    } catch(e){}
    syncSettingsPanelCombatDOM();
  });
}

// ========== 设置（音量/亮度等，持久化） ==========
function getSettings(){
  const sa = getStorageAdapter();
  if(sa && typeof sa.getSettings === 'function'){
    try { return sa.getSettings(); } catch(e){}
  }
  try { return Object.assign({bgm:0.5, sfx:0.65, voiceVol:0.90, voiceEnabled:true, bright:1}, JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}')); }
  catch(e){ return {bgm:0.5, sfx:0.65, voiceVol:0.90, voiceEnabled:true, bright:1}; }
}
function setSetting(k, v){
  if(k==='combatRingAssist' || k===COMBAT_RING_ASSIST_KEY){
    setCombatRingAssistMode(v, { source: 'game-setSetting' });
    return;
  }
  if(k==='combatCasualMode' || k===COMBAT_CASUAL_MODE_KEY){
    setCombatCasualMode(v, { source: 'game-setSetting' });
    return;
  }
  if(k==='combatAutoEndTurn' || k===COMBAT_AUTO_END_KEY){
    setCombatAutoEndTurn(v, { source: 'game-setSetting' });
    return;
  }
  const sa = getStorageAdapter();
  const useAdapter = !!(sa && typeof sa.patchSettings === 'function');
  if(!useAdapter){
    const s = getSettings(); s[k]=v;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch(e){}
  }
  // 只应用被改动的项：改亮度绝不触碰 bgm / voice，避免滑动亮度时音频反复淡入淡出卡顿
  if(k==='bgm'){ bgmSetVolume(v, { syncSettings: useAdapter }); }
  else if(k==='sfx'){ sfxSetVolume(v, { syncSettings: useAdapter }); }
  else if(k==='voiceVol'){
    const nv = Math.max(0, Math.min(1, Number.isFinite(Number(v)) ? Number(v) : 0.90));
    if(useAdapter) patchStorageSettingsSafe({ voiceVol: nv });
    try {
      const pct = Math.round(nv * 100);
      const sl = $('set-voice');
      if(sl && Number(sl.value) !== pct) sl.value = String(pct);
      const vl = $('set-voice-val');
      if(vl) vl.textContent = pct + '%';
    } catch(e){}
    try {
      if(typeof window !== 'undefined' && window.VoiceEngine && typeof window.VoiceEngine.setVolume === 'function'){
        window.VoiceEngine.setVolume(nv, { syncSettings: false });
      } else {
        if(!useAdapter){
          const raw = JSON.parse(localStorage.getItem(VN_PREFS_KEY) || '{}');
          if(raw && typeof raw === 'object'){
            raw.voiceVol = nv;
            localStorage.setItem(VN_PREFS_KEY, JSON.stringify(raw));
          }
        }
        if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.syncExternalAudioPrefs === 'function'){
          window.VNUx.syncExternalAudioPrefs({ voiceVol: nv });
        }
      }
    } catch(e){}
  }
  else if(k==='voiceEnabled'){
    const flagOn = !!v;
    if(useAdapter) patchStorageSettingsSafe({ voiceEnabled: flagOn });
    try {
      if(typeof window !== 'undefined' && window.VoiceEngine && typeof window.VoiceEngine.setEnabled === 'function'){
        window.VoiceEngine.setEnabled(flagOn, { syncSettings: false });
      } else {
        if(!useAdapter){
          const raw = JSON.parse(localStorage.getItem(VN_PREFS_KEY) || '{}');
          if(raw && typeof raw === 'object'){
            raw.voiceEnabled = flagOn;
            localStorage.setItem(VN_PREFS_KEY, JSON.stringify(raw));
          }
        }
        if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.syncExternalAudioPrefs === 'function'){
          window.VNUx.syncExternalAudioPrefs({ voiceEnabled: flagOn });
        }
      }
    } catch(e){}
  }
  else if(k==='bright'){
    const nBright = Number.isFinite(Number(v)) ? Number(v) : 1;
    if(useAdapter) patchStorageSettingsSafe({ bright: nBright });
    applyBrightness(nBright);
    try {
      const pct = Math.round(nBright * 100);
      const sl = $('set-bright');
      if(sl && Number(sl.value) !== pct) sl.value = String(pct);
      const vl = $('set-bright-val');
      if(vl) vl.textContent = pct + '%';
      if(!useAdapter){
        const raw = JSON.parse(localStorage.getItem(VN_PREFS_KEY) || '{}');
        if(raw && typeof raw === 'object'){
          raw.bright = nBright;
          localStorage.setItem(VN_PREFS_KEY, JSON.stringify(raw));
        }
      }
      if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.syncExternalAudioPrefs === 'function'){
        window.VNUx.syncExternalAudioPrefs();
      }
    } catch(e){}
  }
  else if(useAdapter){
    const patch = {};
    patch[k] = v;
    patchStorageSettingsSafe(patch);
  }
}
function resetSettings(){
  const sa = getStorageAdapter();
  const useAdapter = !!(sa && typeof sa.patchSettings === 'function');
  if(useAdapter){
    patchStorageSettingsSafe({
      bgm: 0.5,
      sfx: 0.65,
      voiceVol: 0.90,
      voiceEnabled: true,
      voiceAutoWait: true,
      voiceInterrupt: true,
      muted: false,
      bgmMuted: false,
      bright: 1
    });
  } else {
    try { localStorage.removeItem(SETTINGS_KEY); } catch(e){}
  }
  bgmSetVolume(0.5, { syncSettings: false, syncVnPrefs: !useAdapter });
  sfxSetVolume(0.65, { syncSettings: false, syncVnPrefs: !useAdapter });
  try {
    if(typeof window !== 'undefined' && window.VoiceEngine){
      if(typeof window.VoiceEngine.setVolume === 'function') window.VoiceEngine.setVolume(0.90, { syncSettings: false, syncVnPrefs: false, notifyVnUx: false });
      if(typeof window.VoiceEngine.setEnabled === 'function') window.VoiceEngine.setEnabled(true, { syncSettings: false, syncVnPrefs: false, notifyVnUx: false });
      if(typeof window.VoiceEngine.setAutoWait === 'function') window.VoiceEngine.setAutoWait(true, { syncSettings: false, syncVnPrefs: false, notifyVnUx: false });
    }
  } catch(e){}
  applyBrightness(1);
  setCombatRingAssistMode('standard', { source: 'game-reset' });
  setCombatCasualMode(false, { source: 'game-reset' });
  setCombatAutoEndTurn(true, { source: 'game-reset' });
  window.RaisingPixelAnim?.setEnabled(true);
  window.VNUx?.setSkipUnread(false);
  try {
    if(!useAdapter){
      const raw = JSON.parse(localStorage.getItem(VN_PREFS_KEY) || '{}');
      if(raw && typeof raw === 'object'){
        raw.bgmVol = 0.5;
        raw.sfxVol = 0.65;
        raw.voiceVol = 0.90;
        raw.voiceEnabled = true;
        raw.voiceAutoWait = true;
        raw.bright = 1;
        raw.combatRingAssist = 'standard';
        raw.combatCasualMode = false;
        raw.combatAutoEndTurn = true;
        localStorage.setItem(VN_PREFS_KEY, JSON.stringify(raw));
      }
    }
    if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.syncExternalAudioPrefs === 'function'){
      window.VNUx.syncExternalAudioPrefs({ bgmVol: 0.5, sfxVol: 0.65, voiceVol: 0.90, voiceEnabled: true, voiceAutoWait: true, combatRingAssist: 'standard', combatCasualMode: false, combatAutoEndTurn: true });
    }
  } catch(e){}
}
function syncAudioAndSettingsFromStorage(detail, opts){
  opts = opts || {};
  if(_inStorageSettingsSync) return;
  _inStorageSettingsSync = true;
  try {
    const sa = getStorageAdapter();
    const s = (detail && typeof detail === 'object')
      ? detail
      : ((sa && typeof sa.getSettings === 'function') ? sa.getSettings() : getSettings());
    if(!s || typeof s !== 'object') return;
    if(Number.isFinite(Number(s.bgm))){
      const nextBgm = Math.max(0, Math.min(1, Number(s.bgm)));
      if(opts.forceApply || Math.abs(nextBgm - bgmVolume) > 0.0005){
        bgmSetVolume(nextBgm, { syncSettings: false, syncVnPrefs: false, fromSettingsEvent: true });
      } else {
        try {
          const pct = Math.round(bgmVolume * 100);
          const sl = $('set-bgm');
          if(sl && Number(sl.value) !== pct) sl.value = String(pct);
          const vl = $('set-bgm-val');
          if(vl) vl.textContent = pct + '%';
        } catch(e){}
      }
    }
    if(Number.isFinite(Number(s.sfx))){
      const nextSfx = Math.max(0, Math.min(1, Number(s.sfx)));
      if(opts.forceApply || Math.abs(nextSfx - sfxVolume) > 0.0005){
        sfxSetVolume(nextSfx, { syncSettings: false, syncVnPrefs: false, fromSettingsEvent: true });
      } else {
        try {
          const pct = Math.round(sfxVolume * 100);
          const sl = $('set-sfx');
          if(sl && Number(sl.value) !== pct) sl.value = String(pct);
          const vl = $('set-sfx-val');
          if(vl) vl.textContent = pct + '%';
        } catch(e){}
      }
    }
    if(typeof s.muted === 'boolean' || typeof s.bgmMuted === 'boolean'){
      const nextMuted = !!(s.muted || s.bgmMuted);
      if(nextMuted !== isMuted()){
        setMuted(nextMuted, { syncSettings: false, fromSettingsEvent: true });
      } else {
        notifyBgmStateChange();
      }
    }
    if(typeof window !== 'undefined' && window.VoiceEngine){
      if(Number.isFinite(Number(s.voiceVol)) && typeof window.VoiceEngine.setVolume === 'function'){
        try {
          const nextV = Math.max(0, Math.min(1, Number(s.voiceVol)));
          const curV = typeof window.VoiceEngine.getVolume === 'function' ? Number(window.VoiceEngine.getVolume()) : NaN;
          if(opts.forceApply || !Number.isFinite(curV) || Math.abs(curV - nextV) > 0.001){
            window.VoiceEngine.setVolume(nextV, { syncSettings: false, syncVnPrefs: false, notifyVnUx: false });
          }
        } catch(e){}
      }
      if(typeof s.voiceEnabled === 'boolean' && typeof window.VoiceEngine.setEnabled === 'function'){
        try {
          const curEn = typeof window.VoiceEngine.isEnabled === 'function' ? !!window.VoiceEngine.isEnabled() : null;
          if(opts.forceApply || curEn !== s.voiceEnabled){
            window.VoiceEngine.setEnabled(s.voiceEnabled, { syncSettings: false, syncVnPrefs: false, notifyVnUx: false });
          }
        } catch(e){}
      }
    }
    if(Number.isFinite(Number(s.bright))){
      const nBright = Number(s.bright);
      applyBrightness(nBright);
      try {
        const pct = Math.round(nBright * 100);
        const sl = $('set-bright');
        if(sl && Number(sl.value) !== pct) sl.value = String(pct);
        const vl = $('set-bright-val');
        if(vl) vl.textContent = pct + '%';
      } catch(e){}
    }
  } finally {
    _inStorageSettingsSync = false;
  }
}
function refreshFromHydratedStorage(){
  reloadCodexFromStorage();
  syncAudioAndSettingsFromStorage(null, { forceApply: false });
  try { updateContinueBtn(); } catch(e){}
  try { syncSettingsPanelCombatDOM(); } catch(e){}
}
if(typeof window !== 'undefined' && typeof window.addEventListener === 'function'){
  window.addEventListener('ves:settingschange', ev => {
    syncAudioAndSettingsFromStorage(ev && ev.detail);
  });
  window.addEventListener('ves:storage-refreshed', () => {
    refreshFromHydratedStorage();
  });
  window.addEventListener('indie:hydrated', () => {
    refreshFromHydratedStorage();
  });
}
function applySettings(){
  const sa = getStorageAdapter();
  if(sa && typeof sa.getSettings === 'function'){
    syncAudioAndSettingsFromStorage(sa.getSettings(), { forceApply: false });
    return;
  }
  let rawStored = null;
  try { rawStored = localStorage.getItem(SETTINGS_KEY); } catch(e){}
  const s = getSettings();
  if(rawStored){
    if(Number.isFinite(Number(s.bgm))) bgmSetVolume(s.bgm, { syncSettings: false, syncVnPrefs: false });
    if(Number.isFinite(Number(s.sfx))) sfxSetVolume(s.sfx, { syncSettings: false, syncVnPrefs: false });
    if(typeof window !== 'undefined' && window.VoiceEngine){
      if(Number.isFinite(Number(s.voiceVol)) && typeof window.VoiceEngine.setVolume === 'function'){
        window.VoiceEngine.setVolume(s.voiceVol, { syncSettings: false, syncVnPrefs: false, notifyVnUx: false });
      }
      if(typeof s.voiceEnabled === 'boolean' && typeof window.VoiceEngine.setEnabled === 'function'){
        window.VoiceEngine.setEnabled(s.voiceEnabled, { syncSettings: false, syncVnPrefs: false, notifyVnUx: false });
      }
    }
  }
  applyBrightness(s.bright);
}
function applyBrightness(v){
  const bg=$('bg'); if(bg) bg.style.filter = (v && v!==1) ? `brightness(${v})` : '';
}
$('btn-panel').onclick=()=>openPanel('status');
$('btn-panel-close').onclick=()=>{ show('panel',0); sfx('modal_close'); };
if($('btn-stats')) $('btn-stats').onclick=()=>openStatsPanel();
if($('btn-stats-close')) $('btn-stats-close').onclick=()=>{ show('stats-overlay',0); sfx('modal_close'); };


// ========== STORY GATES ==========
function checkStoryGates(options={}){
  const queue=[];
  const planned=new Set();
  const hasGate=key=>!!flag(key)||planned.has(key);
  const addGate=(key,condition,sceneId)=>{
    if(hasGate(key)||!condition) return false;
    planned.add(key);
    (Array.isArray(sceneId)?sceneId:[sceneId]).forEach(id=>queue.push(id));
    return true;
  };

  // 门控检查只建立播放队列，不提前写入“已完成”标记。
  const due=sceneId=>storyDateReached(sceneId);
  addGate('ch_first_word', due('s_first_word'), 's_first_word');
  addGate('ch_alice_born', due('s_alice_born'), 's_alice_born');
  addGate('ch_child_days', hasGate('ch_alice_born') && due('s_child_days'), 's_child_days');
  addGate('ch_age4', due('s_age4'), 's_age4');
  addGate('ch_yaoshen', due('s_yaoshen'), 's_yaoshen');
  addGate('ch_sisters_grow', due('s_sisters_grow'), 's_sisters_grow');
  addGate('ch_reno_arrive', due('s_reno_arrive'), 's_reno_arrive');
  addGate('ch_alice_affinity', due('s_alice_affinity'), 's_alice_affinity');
  // s_beatrice_day / s_micro / s_alice_wind_teach 已按规划表移出强制时间队列，改为玩家在地点主动触发
  addGate('ch_interlude_white_night', hasGate('ch_reno_arrive') && due('s_interlude_white_night') && !due('s_academy_start') && S.phase!=='academy' && S.phase!=='journey' && S.phase!=='finale', 's_interlude_white_night');
  addGate('ch_beatrice_leaves', due('s_beatrice_leaves'), 's_beatrice_leaves');

  // 跨过多个节点时，按章节顺序补齐。
  const academyDue=due('s_academy_start');
  addGate('ch_academy', academyDue, 's_academy_start');
  addGate('ch_opening_ceremony', academyDue, 's_opening_ceremony');
  addGate('met_noelle', academyDue, 's_noelle_meet');
  addGate('met_aino', academyDue, 's_aino_meet');
  addGate('met_charlotte', academyDue, 's_charlotte_meet');
  const academyTrack=S.phase==='academy'||hasGate('ch_academy');
  addGate('ch_helena', academyTrack && due('s_helena'), 's_helena');
  addGate('ch_aino_sparring', academyTrack && due('s_aino_sparring'), 's_aino_sparring');
  addGate('met_ajun', academyTrack && hasGate('ch_aino_sparring'), 's_ajun');
  addGate('ch_seven_mountains', academyTrack && hasGate('met_ajun') && due('s_seven_mountains'), 's_seven_mountains');
  addGate('ch_beach', academyTrack && due('s_beach'), 's_beach');
  addGate('ch_ice_melt_1', academyTrack && due('s_ice_melt_1'), 's_ice_melt_1');
  addGate('ch_ice_melt_2', academyTrack && due('s_ice_melt_2'), 's_ice_melt_2');
  addGate('ch_tree', academyTrack && due('s_tree'), 's_tree');
  addGate('ch_star', academyTrack && due('s_star_festival'), 's_star_festival');
  addGate('did_turnpoint', academyTrack && due('s_turnpoint'), 's_turnpoint');

  const journeyTrack=S.phase==='journey'||S.phase==='finale'||hasGate('did_turnpoint');
  addGate('ch_black_name', journeyTrack && (S.alias!=='眷寒渔'||due('s_black_name')), 's_black_name');
  addGate('arrived_jikan', journeyTrack && hasGate('ch_black_name') && (S.dayCount>0||due('s_jikan_arrive')), 's_jikan_arrive');
  addGate('ch_north_forest', journeyTrack && hasGate('arrived_jikan') && due('s_north_forest'), 's_north_forest');
  // s_glow_sheep 已按规划表移出强制时间队列，改为玩家在霁馆主动触发，不阻塞北上主线
  addGate('ch_distant_wind_1', journeyTrack && hasGate('ch_north_forest') && due('s_distant_wind_1'), 's_distant_wind_1');
  addGate('ch_distant_wind_2', journeyTrack && hasGate('ch_distant_wind_1') && due('s_distant_wind_2'), 's_distant_wind_2');
  addGate('ch_words_to_wind', journeyTrack && hasGate('ch_distant_wind_2') && due('s_words_to_wind'), 's_words_to_wind');
  addGate('ch_eye_of_storm', journeyTrack && hasGate('ch_words_to_wind') && due('s_eye_of_storm'), 's_eye_of_storm');
  addGate('ch_leaky_cup', journeyTrack && hasGate('ch_eye_of_storm') && due('s_leaky_cup'), 's_leaky_cup');
  addGate('ch_hearth_and_snow', journeyTrack && hasGate('ch_leaky_cup') && hasGate('ch_distant_wind_2') && due('s_hearth_and_snow'), 's_hearth_and_snow');
  addGate('ch_unseal_winter', journeyTrack && hasGate('ch_hearth_and_snow') && due('s_unseal_winter'), 's_unseal_winter');

  const validQueue=queue.filter((id,index)=>SCENES[id] && queue.indexOf(id)===index);
  if(!validQueue.length) return false;
  if(options.peek) return true;
  if(options.defer){
    S.storyPending=validQueue.slice();
    save();
    return true;
  }
  runSceneQueue(validQueue,0);
  return true;
}
function canRunNorthernVow(resuming){
  if(typeof BranchingDirector === 'undefined' || typeof BranchingDirector.canStartNorthernVow !== 'function') return false;
  if(!resuming && (!S.freeRoam || S.loc !== 'jikan')) return false;
  if(BranchingDirector.canStartNorthernVow(S)) return true;
  // The final line saves its payoff before displaying the closing text.
  return resuming && S.causal?.payoffsTriggered?.northern_vow &&
    (S.phase === 'journey' || S.phase === 'finale') && flag('arrived_jikan') &&
    flag('ch_north_forest') && flag('ch_glow_sheep') && storyDateReached('s_north_forest');
}

function resumePendingStories(){
  const pending=(Array.isArray(S.storyPending)?S.storyPending:[]).filter(id=>SCENES[id] &&
    (id!=='s_jikan_north_vow' || canRunNorthernVow(!S.freeRoam && S.storyPending[0]===id)));
  if(!pending.length){ S.storyPending=[]; return false; }
  return runSceneQueue(pending,0);
}
function runSceneQueue(queue, idx){
  const valid=(queue||[]).filter(id=>SCENES[id]);
  const start=clamp(idx||0,0,valid.length);
  if(start>=valid.length){ storyChain=null; S.storyPending=[]; save(); return false; }
  storyChain = { queue: valid, idx: start };
  S.storyPending=valid.slice(start);
  save();
  stepChain();
  return true;
}
function stageVisualState(previous, next, instant=false){
  if(next.loc && next.loc !== previous.loc){
    S.loc = next.loc;
    updateLocBar({ skipBg:true, skipStage:true });
  }
  if(next.bgKey && (next.bgKey !== previous.bgKey || instant)) setBG(next.bgKey, { stageApplied:true, instant });
  if(next.povId !== previous.povId) setPov(!!next.povId && next.povId !== 'sylvia');
  if(next.cgKey !== previous.cgKey || (next.cgKey && !cgActive)){
    if(next.cgKey) cgShow(next.cgKey, { stageApplied:true, instant });
    else if(cgActive) cgHide(instant, true);
  }
}
function captureStageContinuation(lines){
  if(!currentScene || S._stageSave?.sceneId !== currentScene || !lines.length) return null;
  // Choice callbacks can hand off a plain-data continuation (including AI vignettes).
  // A closure can't be reconstructed from a save. Keep the preceding choice checkpoint in that case.
  try {
    const source = JSON.stringify(lines, (key,value)=>{
      if(typeof value === 'function') throw new TypeError('Script callback');
      return value;
    });
    return { index:S._lineIdx, lines:JSON.parse(source) };
  } catch(e) { return null; }
}
function rememberStageBeat(line, index, route, continuation){
  if(!currentScene || (!route && !continuation)) return;
  const dialogue = {};
  for(const key of ['kind','text','speaker','speakerId','thinkerId','ch','emo','voice','_voiceKind']){
    if(typeof line[key] === 'string') dialogue[key] = line[key];
  }
  if(line.voice === false) dialogue.voice = false;
  dialogue.voiceActor = legacyVoiceActor(line);
  S._lineIdx = continuation?.index ?? route?.[0]?.line ?? index;
  S._stageSave = {
    version:1, sceneId:currentScene, beatId:index, branchPath:route || [],
    state:stageState, dialogue, bgm:line.bgm || sceneBgmType, continuation
  };
}
function rememberStageExpression(){
  const frame = S._stageSave;
  if(frame?.sceneId === currentScene && frame.state.beat === stageState.beat &&
      frame.state.shotId === stageState.shotId && frame.state.sceneInstance === stageState.sceneInstance){
    S._stageSave = { ...frame, state:stageState };
  }
}
function legacyVoiceActor(line){
  const mono = !line.ch && !line.speaker && line.portraits?.length === 1 && line.portraits[0]?.active === true;
  return line.ch || line.speakerId || line.thinkerId || (mono ? line.portraits[0].id : null) ||
    (line.speaker ? line.portraits?.find(p=>p && p.active !== false)?.id || speakerIdFromName(line.speaker) : null);
}
function stageScenePov(id, sc){
  if(Object.hasOwn(sc, 'povId')) return sc.povId;
  return (typeof sc.pov === 'string' ? sc.pov : STAGE_POV[id]) ?? 'sylvia';
}
function beginStageScene(id, sc){
  const state = createStageState({
    sceneInstance:id + ':' + ++stageInstance,
    bgKey:sc.bg || (sc.loc ? LOCS[sc.loc]?.bg : null) || $('bg')?.dataset.cls,
    loc:sc.loc || S.loc,
    povId:stageScenePov(id, sc),
    mode:sc.mode || 'ensemble',
    look:sc.useOriginalSylvia ? 'original' : 'auto'
  });
  commitStage(state, true);
}

let stageLoadPending = false;
function validStageSnapshot(state){
  if(!state || state.surface !== 'vn' || !STAGE_MODES.has(state.mode) ||
      !Number.isInteger(state.shotId) || !Number.isInteger(state.beat) ||
      typeof state.bgKey !== 'string' || !state.actors || !state.seatsByActor || !state.departed) return false;
  const actors = Object.entries(state.actors);
  return actors.every(([id,a])=>Object.hasOwn(CHARS,id) && STAGE_SEATS.includes(a?.seat)) &&
    new Set(actors.map(([,a])=>a.seat)).size === actors.length &&
    (!(state.cgKey || state.mode === 'empty') || !actors.length);
}
function consumeStageResume(id, lines){
  const loading = stageLoadPending || S._resumeSceneId === id;
  stageLoadPending = false;
  const frame = S._stageSave;
  const saved = loading && frame?.version === 1 && frame.sceneId === id && validStageSnapshot(frame.state) &&
    Array.isArray(frame.branchPath) && Number.isInteger(frame.beatId) ? frame : null;
  const rawIndex = loading ? S._resumeLineIdx ?? S._lineIdx : 0;
  const index = lines.length ? clamp(Math.floor(Number(rawIndex) || 0), 0, lines.length - 1) : 0;
  delete S._resumeLineIdx;
  delete S._resumeSceneId;
  delete S._stageSave;
  return { loading, index, saved };
}
function restoreVisualStateBeforeLine(lines, targetIdx){
  const previous = stageState;
  let result = previous;
  let bgm = null;
  for(const row of lines.slice(0, targetIdx)){
    if(!row || row.if) continue;
    const command = normalizeStageLine(row, result, currentScene);
    result = reduceStage(result, command);
    if(row.bgm) bgm = row.bgm;
    if(row.goto || row.freeRoam) break;
  }
  commitStage(result, true);
  stageVisualState(previous, result, true);
  if(bgm) bgmSceneStart(bgm);
}
function resumeStagePlayback(lines, done, resume){
  const rootOptions = { trackSceneIdx:true, route:[] };
  const frame = resume.saved;
  if(frame){
    const continuation = frame.continuation;
    let list = Array.isArray(continuation?.lines) ? continuation.lines : lines;
    let finish = list === lines ? done : null;
    const route = [];
    for(const step of frame.branchPath){
      const parent = list, parentDone = finish, path = route.slice();
      const choices = parent[step.line]?.choices;
      let options;
      try { options = typeof choices === 'function' ? choices() : choices; }
      catch(e) { break; }
      const choice = options?.[step.choice];
      if(!Array.isArray(choice?.lines)) break;
      route.push(step);
      list = choice.lines;
      finish = choice.done || (()=>playLines(parent, parentDone, {
        startIdx:step.line + 1, trackSceneIdx:!path.length, route:path
      }));
    }
    if(route.length === frame.branchPath.length && list[frame.beatId] != null){
      const previous = stageState;
      const camera = frame.state.camera;
      const restored = { ...frame.state, sceneInstance:previous.sceneInstance,
        camera:STAGE_CAMERAS.has(camera?.mode) && Object.hasOwn(frame.state.actors, camera.target)
          ? camera : STAGE_FULL_CAMERA };
      commitStage(restored, true);
      stageVisualState(previous, restored, true);
      if(frame.bgm && frame.bgm !== sceneBgmType) bgmSceneStart(frame.bgm);
      playLines(list, finish, {
        startIdx:frame.beatId, trackSceneIdx:!route.length && !continuation,
        route:continuation ? null : route, continuation, restored:frame.dialogue
      });
      return;
    }
  }
  if(resume.index > 0) restoreVisualStateBeforeLine(lines, resume.index);
  playLines(lines, done, { ...rootOptions, startIdx:resume.index, instantFirst:resume.loading, skipFirstEffects:resume.index > 0 });
}

function stepChain(){
  if(!storyChain) return;
  if(storyChain.idx >= storyChain.queue.length){
    storyChain = null;
    S.storyPending=[];
    save();
    return;
  }
  const currentIdx=storyChain.idx;
  const id = storyChain.queue[storyChain.idx++];
  const sc = SCENES[id];
  if(!sc){ stepChain(); return; }
  if(id==='s_jikan_north_vow' && !canRunNorthernVow(!S.freeRoam && S.storyPending[0]===id)){
    if(storyChain.idx < storyChain.queue.length) stepChain();
    else recoverBlockedNorthernVow();
    return;
  }
  S.storyPending=storyChain.queue.slice(currentIdx);
  openStageScene(id, sc, ()=>{
    markStoryGateCompleted(id);
    if(storyChain && storyChain.idx < storyChain.queue.length) stepChain();
    else { storyChain = null; enterFreeRoam({ deferGreeting:true }); }
  });
}

function openStageScene(id, sc, done){
  const pov = stageScenePov(id, sc);
  const outgoing = (stageState.beat > 0 || S.freeRoam) && isOverlayVisible('game-screen') &&
    !isOverlayVisible('title-screen');
  const pause = stagePauseSpec(sc, outgoing && stageState.povId !== pov, pov);
  const loading = stageLoadPending || S._resumeSceneId === id;
  const open = ()=>{
    currentScene = id;
    if(typeof window!=='undefined'&&window.VoiceEngine&&typeof window.VoiceEngine.stop==='function') window.VoiceEngine.stop({ reason: 'scene_change', clearCurrent: true });
    if(typeof VNUx!=='undefined'&&VNUx.onSceneStart) VNUx.onSceneStart(id);
    resetDialogAdvanceState();
    S.freeRoam = false;
    roamDialogActive = false;
    awaitingChoice = false;
    setAwaitingChoiceUI(false);
    setDialogHidden(false);
    show('action-bar', 0);
    show('hotspots', 0);
    document.body.classList.remove('roam', 'roam-dialog');
    $('portraits')?.classList.remove('roam-npc');
    if(cgActive || isOverlayVisible('cg-screen')) cgHide(true);
    const box = $('choices'); if(box) box.innerHTML = '';
    show('game-screen', 1);
    beginStageScene(id, sc);
    if(sc.bg) setBG(sc.bg, { stageApplied:true, instant:stageLoadPending });
    if(id === 's_start') delete bgmGroupIdx.peaceful;
    bgmSceneStart(sc.bgm); // 记录并播放场景 bgm，贯穿整个场景
    if(sc.phase) S.phase = sc.phase;
    if(sc.loc){ S.loc = sc.loc; updateLocBar({ skipBg:!!sc.bg, skipStage:true }); }
    else { show('loc-bar', 0); }
    updateHUD();
    syncStageChromeMode();
    syncRaisingHubSafe();
    // 「视角」演出：pov 场景隐藏顶部 HUD，非 pov 场景务必恢复
    setPov(stageState.povId !== 'sylvia' && stageState.povId !== null);
    const scLines = sc.lines || [];
    const resume = consumeStageResume(id, scLines);
    S._lineIdx = resume.index;
    resumeStagePlayback(scLines, done, resume);
    save();
  };
  if(pause && !loading && (!stageInstant() || (pause.chapter && window.VNUx?.isSkipMode?.())) && !stagePause){
    ++lineGen;
    resetDialogAdvanceState();
    beginStagePause(pause, open, outgoing);
  } else open();
}

// ========== SCENES ==========
const SCENES = {};
function recoverBlockedNorthernVow(){
  currentScene = null;
  storyChain = null;
  S.storyPending=[];
  if(!checkStoryGates()) enterFreeRoam({restoreLoc:true, deferGreeting:true});
}

function runScene(id){
  if(id==='s_jikan_north_vow'){
    const resuming = !S.freeRoam && (currentScene===id || S.storyPending[0]===id);
    if(!canRunNorthernVow(resuming)){
      if(resuming) recoverBlockedNorthernVow();
      return false;
    }
  }
  if(currentScene && currentScene!==id) markStoryGateCompleted(currentScene);
  storyChain = null;
  S.storyPending=[id];
  const sc = SCENES[id];
  if(!sc){ console.warn('missing scene', id); toast('前路迷雾未散，暂且折返歇脚。'); enterFreeRoam({ deferGreeting: true }); return; }
  openStageScene(id, sc, sc.done);
}

// ----- PROLOGUE -----
// ※ 旧版 s_start 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_first_word 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_alice_born 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_yaoshen 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// childhood hub trigger for first word
// ※ 旧版 s_child_hub 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ===== 三姐妹的岁月 (5岁) =====
// ※ 旧版 s_sisters_grow 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ===== 遇见雷纳德叔叔 (6岁) =====
SCENES.s_reno_arrive = {
  bgm:'cheerful2', bg:'bg-img-dining bg-hall', loc:'dining', phase:'youth',
  card:{vol:'第一卷', t:'第四章', s:'浪人叔叔'},
  lines:[
    SCENE_CUT({ bg:'bg-img-dining bg-hall', loc:'dining' }),
    NARR('六岁。传说中那个“离家出走”的叔叔回来了。'),
    NARR('雷纳德·维斯特利亚，我父亲的弟弟，据说年轻时和阿斯拉魔法大学的校长法神是同学。父亲总是衣着整齐，坐在哪里都像在接见使节；这位叔叔却仿佛刚和泥坑打完一架，还输得很彻底。'),
    ENTER('reno'),
    ENTER('beatrice'),
    ENTER('sophia'),
    ENTER('claude'),
    NARR('他出现在餐厅门口时，肩上背着巨大的旅行包，靴子沾满泥，斗篷边缘还挂着枯草。他张开双臂，笑得像个成功混进宴会的骗子。'),
    TALK('reno', 'normal', '惊喜！我回来啦！', { speaker:'雷纳德' }),
    NARR('父亲抬手扶住额头。母亲笑着摇头。贝阿特丽丝姐姐反应最热烈，冲上去便是一拳。'),
    NARR('叔叔脚下的地砖轻轻抬了一下。姐姐的拳头擦过他肩膀，整个人跟着失去平衡。叔叔伸手揪住她的后领，让她悬在半空晃了晃。'),
    TALK('reno', 'normal', '不错，见面礼很有精神。', { speaker:'雷纳德' }),
    TALK('beatrice', 'normal', '放我下来！你耍赖！', { speaker:'贝阿特丽丝' }),
    TALK('reno', 'normal', '我只是提醒地板配合一下。', { speaker:'雷纳德' }),
    TALK('claude', 'normal', '雷纳德，别拿餐厅地板练魔法。', { speaker:'克劳德' }),
    TALK('reno', 'normal', '知道了，哥。你还是这么爱护地板。', { speaker:'雷纳德' }),
    NARR('母亲叫人准备热水，又让叔叔先把靴子脱掉。叔叔低头看了看一路延伸到餐厅门口的泥脚印，试图用一句“旅人的勋章”蒙混过关。母亲只看了他一眼，他便老老实实退回门外。'),
    NARR('叔叔在家住了些日子。起初我以为他的主要用途是增加餐桌音量，后来才发现，他还负责把所有普通晚餐变成旅行见闻会。'),
    SCENE_CUT({ cg:'reno_story.webp' }),
    TALK('reno', 'normal', '驰驽帝国北边的森林里，有一种雪狼，站起来比我还高。', { speaker:'雷纳德', stage:{ cg:'reno_story.webp' } }),
    NARR('贝阿特丽丝姐姐听得眼睛发亮，恨不得马上拿剑出发。父亲却慢慢放下茶杯。', { cg:'reno_story.webp' }),
    TALK('claude', 'normal', '你上封信里说，它只比猎犬大一点。', { speaker:'克劳德', stage:{ cg:'reno_story.webp' } }),
    TALK('reno', 'normal', '北方伙食好，最近长高了。', { speaker:'雷纳德', stage:{ cg:'reno_story.webp' } }),
    TALK('claude', 'normal', '你离开那片森林已经很久了。', { speaker:'克劳德', stage:{ cg:'reno_story.webp' } }),
    TALK('reno', 'normal', '那就说明它们长得更高了。', { speaker:'雷纳德', stage:{ cg:'reno_story.webp' } }),
    SCENE_CUT({ bg:'bg-img-dining bg-hall bg-night', loc:'dining', cg:'end' }),
    ENTER('reno'),
    ENTER('beatrice'),
    ENTER('claude'),
    ENTER('alice'),
    NARR('姐姐完全没有察觉故事正在失去可信度，还追问雪狼跑起来有多快。叔叔拿起餐巾，随手一抖。柔软布料在风中鼓起，转眼折成一只尖耳长尾的狼，沿餐桌向前奔跑。'),
    NARR('茶杯里的水升到半空，变成弯弯曲曲的河流；糖罐旁的方糖堆成雪山；烛火被风压低，贴着桌面掠过，仿佛远方落日。'),
    NARR('餐巾狼越过杯碟，从方糖山顶一跃而下。贝阿特丽丝姐姐激动得站上椅子给它加油。爱丽丝坐在我旁边，目光一直跟着那只狼，连手里的书都忘了翻。'),
    TALK('alice', 'normal', '……那里的风很大吗？森林里也会有暴风雪？', { speaker:'爱丽丝' }),
    TALK('reno', 'normal', '平地上的风更凶，进了林子会被树挡住。不过雪积得深，迷路以后很难判断方向。', { speaker:'雷纳德' }),
    TALK('alice', 'normal', '暴风雪会持续多久？', { speaker:'爱丽丝' }),
    TALK('reno', 'normal', '有时很快就停，有时会久到让人忘记天空原来的颜色。', { speaker:'雷纳德' }),
    NARR('我抬头看向叔叔。他正端着茶继续讲故事，根本没有看那只狼。水流、风、火焰和桌面的方糖却都在他的控制下各自移动，没有撞翻杯子，也没有烧到桌布。'),
    NARR('叔叔嘴里的雪狼也许只有一半可信，他的魔法却没有掺水。'),
    SCENE_CUT({ bg:'bg-img-nursery bg-room', loc:'nursery' }),
    NARR('那天下午，家庭教师临时有事，我比平常早些回房。门虚掩着，里面传来木头摩擦的声音。我推门进去，看见书柜被挪开一半，叔叔正蹲在墙角，外套下摆和靴子还露在外面。'),
    ENTER('sylvia'),
    ENTER('reno'),
    TALK('sylvia', 'normal', '叔叔？', { speaker:'希尔维亚' }),
    TALK('reno', 'normal', '你今天怎么回来得这么早？', { speaker:'雷纳德' }),
    TALK('sylvia', 'normal', '我回自己的房间还要挑时候？', { speaker:'希尔维亚' }),
    TALK('reno', 'normal', '这里以前归我。', { speaker:'雷纳德' }),
    NARR('他拍了拍身旁的墙板。'),
    TALK('reno', 'normal', '我回来拿点旧东西。', { speaker:'雷纳德' }),
    TALK('sylvia', 'normal', '里面放着什么？', { speaker:'希尔维亚' }),
    TALK('reno', 'normal', '年轻人的尊严。', { speaker:'雷纳德' }),
    NARR('叔叔从松动的墙板后拖出一只旧铁盒。盒盖带着学院纹章，边缘已经生锈。他刚拍掉灰尘，我便伸手掀开一角。'),
    NARR('里面没有宝石，也没有秘密魔法书，只有一叠发黄的处分单。最上面那张并排写着叔叔、如今的法神和风神当年的姓名。'),
    NARR('处分缘由写得很长，大意是他们未经允许启用典礼飞舟，在开学礼期间撞坏着陆台，还让创始人雕像的脑袋掉进了喷泉。'),
    NARR('纸张背面有一行醒目的红字：雷纳德承担维修费。'),
    TALK('sylvia', 'normal', '最后是谁付的钱？', { speaker:'希尔维亚' }),
    TALK('reno', 'normal', '法神先替我垫了。那时候我的钱已经花光，你祖父又坚持让我自己承担后果，一枚铜币也不肯替我出。', { speaker:'雷纳德' }),
    TALK('sylvia', 'normal', '你们为什么偷飞舟？', { speaker:'希尔维亚' }),
    TALK('reno', 'normal', '这个嘛，说来话长。', { speaker:'雷纳德' }),
    TALK('sylvia', 'normal', '那就慢慢说。', { speaker:'希尔维亚' }),
    NARR('叔叔伸手来拿处分单。我按住铁盒，薄冰沿盒底蔓延，将它牢牢冻在地板上。'),
    NARR('他拉了一下，铁盒纹丝不动。脸上的笑意慢慢收了起来。叔叔蹲下看了看冰层，又抬头看我。'),
    TALK('reno', 'normal', '你没念咒？', { speaker:'雷纳德' }),
    TALK('sylvia', 'normal', '用不着。', { speaker:'希尔维亚' }),
    NARR('我们对视了一会儿。他答应以后讲，我则从水杯里引出一点水，在掌心凝成冰晶。晶体并不大，边缘还算整齐。叔叔接过去，对着灯光转了转。'),
    NARR('他将冰晶放到桌上，屈指轻轻一弹。冰晶朝我飞来，速度不快，却足够突然。'),
    NARR('我下意识抬手，在半空重新凝出一层冰面。两块冰撞在一起，发出清脆的响声，全都落到地毯上。'),
    TALK('reno', 'normal', '反应不错嘛。不过你只想着挡。', { speaker:'雷纳德' }),
    TALK('sylvia', 'normal', '挡住最安全。', { speaker:'希尔维亚' }),
    TALK('reno', 'normal', '可有时候挡住了，麻烦还留在原地。', { speaker:'雷纳德' }),
    NARR('叔叔抬起手。掉在地上的碎冰重新融成水，沿地毯表面滑行，聚成一颗透明水球。水球绕过椅背，浮到窗外，才安静落进花盆。整个过程没有弄湿地毯，也没有碰到房里的其他东西。'),
    TALK('reno', 'normal', '魔法除了放出去，还得知道怎么收回来。你很会让冰出现，接下来可以练练怎么让它结束。', { speaker:'雷纳德', stage:{ cam:'bust' } }),
    NARR('土、水、风、火在他手里衔接得自然，像原本就是同一个魔法。', { cam:'full' }),
    TALK('sylvia', 'normal', '叔叔是什么亲和？', { speaker:'希尔维亚' }),
    TALK('reno', 'normal', '一个也没有。', { speaker:'雷纳德' }),
    TALK('sylvia', 'normal', '没有亲和也能学这么多？', { speaker:'希尔维亚' }),
    TALK('reno', 'normal', '亲和是哪种魔力更听话，天赋是你能多快看懂它。', { speaker:'雷纳德' }),
    NARR('叔叔点了点自己的脑袋。'),
    TALK('reno', 'normal', '我在后一件事上一直很擅长。', { speaker:'雷纳德' }),
    TALK('reno', 'normal', '这么小就能控制到这个程度，家里出了个小怪物啊。', { speaker:'雷纳德' }),
    NARR('叔叔拍拍我的肩膀，让我继续练习，却别急着把所有本事都展示给别人看。魔法大学里聪明人很多，好胜的人也多。真正遇上麻烦时，留一点别人没见过的东西，总比把底牌贴在额头上安全。'),
    TALK('reno', 'normal', '等你以后去了魔法大学，有人欺负你，就报我名字。', { speaker:'雷纳德' }),
    TALK('sylvia', 'normal', '报了有用吗？', { speaker:'希尔维亚' }),
    TALK('reno', 'normal', '大概有用吧。前提是法神忘了那笔维修费。', { speaker:'雷纳德' }),
    TALK('reno', 'normal', '所以我才回来拿它。', { speaker:'雷纳德' }),
    ENTER('claude'),
    NARR('他用一缕火融开盒底的冰，抱起铁盒准备离开。房门却在这时被人推开，父亲站在外面，目光先落在移开的书柜上，又落到叔叔怀里的盒子。'),
    TALK('claude', 'normal', '找到了？', { speaker:'克劳德' }),
    NARR('叔叔抱着铁盒，沉默了一会儿。'),
    TALK('reno', 'normal', '你一直知道？', { speaker:'雷纳德' }),
    TALK('claude', 'normal', '处分单当年就寄过副本。', { speaker:'克劳德' }),
    TALK('reno', 'normal', '那你为什么还留着这个盒子？', { speaker:'雷纳德' }),
    NARR('父亲看了他一眼。'),
    TALK('claude', 'normal', '总得给你留个回来的理由。', { speaker:'克劳德', stage:{ cam:'bust' } }),
    NARR('叔叔少见地没有接话。', { cam:'full' }),
    NARR('父亲转身往外走，走出几步后又停下来。'),
    TALK('claude', 'normal', '书柜复原。地板上的冰擦干净。晚饭前做完。', { speaker:'克劳德' }),
    EXIT('claude'),
    TALK('reno', 'normal', '知道了，哥。', { speaker:'雷纳德' }),
    NARR('叔叔嘴上答应，回头便把铁盒塞进我怀里，自己去搬书柜。'),
    NARR('他们当年偷走飞舟的真正原因，叔叔依然没有讲。不过我记住了。'),
    SCENE_CUT({ bg:'bg-img-hallway bg-hall' }),
    ENTER('reno'),
    ENTER('alice'),
    ENTER('beatrice'),
    ENTER('claude'),
    NARR('爱丽丝问他以后还会不会回来。'),
    TALK('reno', 'normal', '想听新故事了？', { speaker:'雷纳德' }),
    NARR('爱丽丝点头。'),
    TALK('reno', 'normal', '那我就回来。', { speaker:'雷纳德' }),
    NARR('他说得随意，爱丽丝却听得很认真。'),
    EXIT('reno'),
    NARR('马车驶出大门时，贝阿特丽丝姐姐追着挥手，直到车影消失。父亲站在台阶上，仍然板着脸。等大家都准备回屋，我才听见他低声说了一句。'),
    TALK('claude', 'normal', '下次回来，至少提前写封信。', { speaker:'克劳德' }),
    NARR('叔叔当然听不到。不过我觉得，他大概知道。'),
    SCENE_CUT({ bg:'bg-img-nursery bg-room', loc:'nursery' }),
    ENTER('sylvia'),
    {...THINK('sylvia', '至于报叔叔名字这件事，我仍然决定谨慎处理。至少先等他把欠法神的钱还清。'), know:'reno', knowD:20, freeRoam:true}
  ]
};


// ===== 爱丽丝亲和测试 (7岁) =====
// ※ 旧版 s_alice_affinity 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

SCENES.s_beatrice_leaves = {
  bgm:'peaceful', bg:'bg-img-hallway bg-hall', phase:'youth',
  lines:[
    SCENE_CUT({ bg:'bg-img-ownroom bg-room' }),
    ENTER('sylvia'),
    ENTER('beatrice'),
    NARR('十岁。姐姐十二岁，妹妹八岁。姐姐要去魔法大学了。'),
    TALK('beatrice', 'normal', '我要去上学了！', { speaker:'贝阿特丽丝' }),
    NARR('她把行李箱当战车一样推来推去。'),
    TALK('beatrice', 'normal', '等我毕业了，我就是全大陆最厉害的魔法师！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '……你这目标是不是有点太大了。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '那当然！梦想就要大一点！', { speaker:'贝阿特丽丝' }),
    NARR('她在房间里转来转去，一会儿塞两件衣服，一会儿又跑来找我说话。'),
    TALK('beatrice', 'normal', '你们两年后也会来的对吧？', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '嗯。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '到时候我带你们参观！我知道哪里有好吃的！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '……你还没去怎么知道哪里有吃的。', { speaker:'希尔维亚' }),
    SCENE_CUT({ bg:'bg-img-hallway bg-hall' }),
    ENTER('sylvia'),
    ENTER('beatrice'),
    ENTER('alice'),
    NARR('我看着她，心里稍微有点不舍。虽然她很吵，很闹腾，还经常闯祸，但这还是我们第一次分开住。'),
    TALK('sylvia', 'normal', '……会想你的。', { speaker:'希尔维亚' }),
    NARR('姐姐愣了一下，然后嘿嘿笑了，一把抱住我。'),
    TALK('beatrice', 'normal', '什么嘛，说得像生离死别一样！', { speaker:'贝阿特丽丝', stage:{ cam:'closeup' } }),
    NARR('她抱得很紧，我差点喘不过气。', { cam:'full' }),
    TALK('beatrice', 'normal', '放心，我每个月都会回来的！还会给你们写信！写很长很长的信！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '……嗯。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '你要照顾好爱丽丝！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '……知道了。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '还有，不许偷偷变得比我厉害！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '……这个看情况。', { speaker:'希尔维亚' }),
    NARR('她松开我，又去抱了抱爱丽丝。'),
    TALK('beatrice', 'normal', '等我回来！', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……嗯。一路顺风，贝阿特丽丝姐姐。', { speaker:'爱丽丝' }),
    EXIT('beatrice'),
    NARR('马车渐渐远去，姐姐的嗓门也听不见了。'),
    {...NARR('公爵府突然变得安静下来。安静得有点不习惯。'), freeRoam:true}
  ]
};

// ----- ACADEMY -----
// ※ 旧版 s_academy_start 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_noelle_meet 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_charlotte_meet 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

SCENES.s_huke = {
  bgm:'cheerful1', bg:'bg-img-town bg-town', phase:'academy',
  lines:[
    {text:'王都中央材料市场占了整整三条街。干草药的苦味、矿石粉尘的涩味，再加上不知哪个摊位在熬魔物骨汤的膻味，三种气味在半空打架，谁也没赢。', task:'market_walk'},
    {text:'摊位一个挨一个，从低级药草到珍稀矿石应有尽有。有穿公会马甲的冒险者在讨价还价，也有小贩蹲在路边，面前铺一块布，摆几把草和几块灰扑扑的石头。'},
    {text:'和学院里那些窗明几净的教室一比，像是两个世界。'},
    {text:'既然来了，就逛逛吧。'},
    {text:'刚拐进第二条街，巷口那边就吵起来了。'},
    {ch:'huke', speaker:'虎克', text:'把东西放下！'},
    {text:'是个小孩的声音，带着哭腔，又硬撑着不肯真哭出来。'},
    {speaker:'冒险者', text:'小鬼，识相点。这几株银丝草值不少钱吧？你爹呢？'},
    {ch:'huke', speaker:'虎克', text:'跟你没关系！这是我爹采的！'},
    {text:'三个穿皮甲的青年围着一个小男孩。男孩八九岁的样子，衣服洗得发白，怀里死死抱着一个布包，眼眶红了一圈，嘴唇在抖，手却一点没松。'},
    {text:'三个人胸口都别着铜色徽章，初级冒险者，比普通人强不了多少。不过对一个八岁的孩子来说，大概已经和三座山差不多了。'},
    {text:'领头的伸手去拽布包。男孩被带得往前踉跄一步，膝盖磕在石板上，还是没撒手。'},
    {text:'我一般不爱管闲事。可他抱着布包的样子让我想起一个人，等回过神，话已经出口了。'},
    {speaker:'希尔维亚', text:'三个大人抢一个小孩，不嫌丢人吗？'},
    {text:'三个人一起回头，看见巷口站着个十二岁的丫头，手还插在口袋里，脸上明明白白写着“就这”。'},
    {speaker:'冒险者', text:'小姑娘，没你的事，走吧走吧。'},
    {text:'我没走，往前挪了两步。旁边那个扯了扯领头的袖子，朝我的头发努了努嘴。'},
    {speaker:'冒险者', text:'就算是贵族家的小姐，这也是市场上的事。我们冒险者公会——'},
    {speaker:'希尔维亚', text:'公会的规矩是抢小孩？要不我去问问公会长。'},
    {speaker:'冒险者', text:'谁抢了！这小鬼的东西本来就是——'},
    {text:'后面的故事我懒得听。白霜贴着地面爬过去，把三双靴子冻在了石板上。'},
    {text:'领头的低头看了一眼自己的脚，又抬头看我，喉结滚了一下。'},
    {speaker:'冒险者', text:'你……你是什么人？'},
    {speaker:'希尔维亚', text:'希尔维亚·维斯特利亚。'},
    {text:'我其实不喜欢报家名。只是有些时候，它比魔法省事。'},
    {speaker:'冒险者', text:'误会，都是误会，我们这就走——'},
    {speaker:'希尔维亚', text:'东西。'},
    {text:'三个人弯着腰（脚还冻着，姿势相当别扭）把散在地上的银丝草一株一株捡起来，恭恭敬敬递到男孩面前。我这才把冰化了。'},
    {text:'他们跑得比刚才抢东西的时候利索多了。'},
    {bgm:'peaceful2', text:'巷子里安静下来。'},
    {text:'男孩还蹲在地上，抱着布包，膝盖磕破了一块。他抬起头看我。棕色短发，琥珀色的眼睛，长得挺清秀——'},
    {text:'等一下，这个眼睛的颜色。'},
    {speaker:'希尔维亚', text:'没事吧？疼不疼？'},
    {ch:'huke', speaker:'虎克', text:'不……不疼。'},
    {text:'疼得在抖还说不疼，挺硬气的。'},
    {text:'我从背包里摸出半卷绷带（系统背包偶尔还是有点用的），给他把膝盖包上。'},
    {ch:'huke', speaker:'虎克', text:'谢、谢谢姐姐……'},
    {text:'声音软软的，和刚才冲着三个大人喊“放手”的那个小孩判若两人。'},
    {speaker:'希尔维亚', text:'你叫什么？'},
    {ch:'huke', speaker:'虎克', text:'虎克。', know:'huke', knowD:40, flag:'met_huke'},
    {speaker:'希尔维亚', text:'一个人来的？'},
    {ch:'huke', speaker:'虎克', text:'不是。我跟爹来的。爹在市场西边摆摊，卖银丝草和月蓝矿石。我说去旁边转转，然后就……迷路了。'},
    {speaker:'希尔维亚', text:'家在哪？'},
    {ch:'huke', speaker:'虎克', text:'格林镇。坐马车要大半天。'},
    {text:'王都南边的一个农镇，地图课上见过这个名字。'},
    {speaker:'希尔维亚', text:'跑这么远，就为了转转？'},
    {text:'他抿着嘴犹豫了一会儿。'},
    {ch:'huke', speaker:'虎克', text:'我想去看看姐姐的学校。我姐姐在魔法大学念书。'},
    {ch:'huke', speaker:'虎克', text:'她是考进去的！平民很少有人考得进去！她特别厉害，成绩是第一名！'},
    {text:'刚才还快哭了的小孩，这会儿嗓门大得半条巷子都听得见。'},
    {speaker:'希尔维亚', text:'她叫什么名字？'},
    {text:'其实我已经猜到了。'},
    {ch:'huke', speaker:'虎克', text:'诺艾儿！'},
    {text:'他把这三个字念得又响又骄傲，像在念一面奖牌上的名字。'},
    {text:'果然。琥珀色的眼睛，人很瘦，说话硬气，一脸“我不需要帮忙”，这对姐弟简直是一个模子里刻出来的。'},
    {text:'区别只在于，弟弟还没学会把情绪全藏起来。'},
    {speaker:'希尔维亚', text:'我认识你姐姐。我们是同学。'},
    {ch:'huke', speaker:'虎克', text:'真的吗！姐姐在学校过得好吗？吃得饱吗？睡得够不够？她有没有朋友？'},
    {text:'问题一个接一个砸过来。我想了想。'},
    {text:'吃得饱吗——大概吧，虽然每回都只打最便宜的两样菜。'},
    {text:'睡得够吗——一天三四个小时，不够。'},
    {text:'有没有朋友——应该有。至少我觉得我们算。'},
    {speaker:'希尔维亚', text:'她过得挺好的，成绩第一名，比第二名高不少。'},
    {bgm:'emotional1', ch:'huke', speaker:'虎克', text:'那就好。姐姐从来不说。每次写信都说一切都好，让我们别担心。妈妈老觉得她报喜不报忧……'},
    {ch:'huke', speaker:'虎克', text:'不过姐姐每次写信都会画画！画学校里的东西！画过一个很高很高的钟塔，画过食堂的提拉什么——'},
    {speaker:'希尔维亚', text:'提拉米苏。'},
    {ch:'huke', speaker:'虎克', text:'对对对提拉米苏！还画过晚上会发光的草！画得可好了，我都收着呢！'},
    {text:'诺艾儿的每一分钟都排得满满当当，可她还是会抽出时间，给一个没来过王都的八岁弟弟，画她每天看见的风景。'},
    {text:'一座钟塔，一份提拉米苏，一株月光草。那些她自己舍不得买的东西，她画下来寄回去。'},
    {text:'嘴上说不出口的，就画给你看。这大概就是诺艾儿说“一切都好”的方式。'},
    {speaker:'希尔维亚', text:'这些是你爹要卖的？'},
    {ch:'huke', speaker:'虎克', text:'嗯。爹每个月来王都一趟。'},
    {text:'他把布包打开给我看。银白色的细草用麻绳扎成一束一束，码得整整齐齐，旁边还有一捧暗蓝色的碎矿石。品相不错，扎得也仔细。'},
    {speaker:'希尔维亚', text:'全卖掉能有多少？'},
    {ch:'huke', speaker:'虎克', text:'五六个银币吧。好的时候能到八个。'},
    {text:'学院食堂的提拉米苏五铜一份。他们家每个月进一趟城，挣的钱大约是十几份提拉米苏。'},
    {text:'我什么也没说。'},
    {speaker:'希尔维亚', text:'走吧，我送你回西边。'},
    {ch:'huke', speaker:'虎克', text:'可我还没看到姐姐的学校……'},
    {speaker:'希尔维亚', text:'你爹发现你不见了，肯定急坏了。'},
    {text:'他咬了咬嘴唇。'},
    {ch:'huke', speaker:'虎克', text:'……好吧。'},
    {text:'市场里人多，虎克个子矮，挤在人堆里只看得见一片腰带。我牵着他，免得再丢一回。他的手很小，掌心却有点糙，不大像八岁孩子的手。'},
    {ch:'huke', speaker:'虎克', text:'姐姐，你是贵族吧？刚才那些人一听你的名字就跑了。'},
    {speaker:'希尔维亚', text:'嗯。'},
    {ch:'huke', speaker:'虎克', text:'我姐姐说，学校里贵族和平民很不一样。'},
    {speaker:'希尔维亚', text:'在哪儿都不一样。'},
    {text:'他安静了一会儿，像是在消化这句话。'},
    {ch:'huke', speaker:'虎克', text:'姐姐考上的那天，我们全家都哭了。妈妈说，她是我们镇头一个到王都念魔法大学的。'},
    {speaker:'希尔维亚', text:'你也哭了？'},
    {ch:'huke', speaker:'虎克', text:'我没哭。我跟姐姐说，你去吧，家里有我呢。'},
    {text:'八岁的孩子说“家里有我”，听着有点逞强，又不全是逞强。'},
    {ch:'huke', speaker:'虎克', text:'她走之前跟我说，好好读书，以后你也来王都。她走了以后家里特别安静。以前她每天晚上教我认字，现在没人教了。'},
    {text:'我想起诺艾儿指尖上的茧。原来不全是给自己写出来的。'},
    {ch:'huke', speaker:'虎克', text:'所以我也要努力。等我长大了也考魔法大学，这样姐姐就不用那么辛苦了。'},
    {speaker:'希尔维亚', text:'你有亲和吗？'},
    {ch:'huke', speaker:'虎克', text:'有！水系的！虽然只能让杯子里的水晃一晃……但是镇里的老师说我天赋不错！'},
    {speaker:'希尔维亚', text:'确实不错。'},
    {text:'这不是客气话。没受过正经训练的孩子，八岁就能让水有反应，已经很难得了。'},
    {text:'他笑了，眼睛弯起来。诺艾儿总绷着脸，他一笑却像装了弹簧。同一个家里养出来的，性子差得真远。'},
    {text:'路过一个糖摊时，我顺手买了一包月光糖果，两铜，塞进他的布包。'},
    {speaker:'希尔维亚', text:'带给你姐姐。'},
    {text:'到了西区第三排，虎克忽然抬手一指。'},
    {ch:'huke', speaker:'虎克', text:'那里！爹的摊子！'},
    {text:'地上铺着一块旧布，几扎银丝草和一小堆月蓝矿石摆得规规矩矩。摊子后头没人，多半是找他去了。'},
    {text:'虎克松开我的手，转过身，认认真真鞠了个躬。鞠得太猛，差点一头栽进旁边的竹筐里。'},
    {ch:'huke', speaker:'虎克', text:'谢谢姐姐！'},
    {ch:'huke', speaker:'虎克', text:'姐姐，今天的事，你能不能别告诉我姐姐？'},
    {speaker:'希尔维亚', text:'为什么？'},
    {ch:'huke', speaker:'虎克', text:'她会骂我。上回我偷偷爬树摔下来，她骂了我一整天。'},
    {text:'我想象了一下。冷着脸，一字一句，每个字都像钉子。确实比一般人骂起来可怕。'},
    {speaker:'希尔维亚', text:'我不说。'},
    {ch:'huke', speaker:'虎克', text:'谢谢姐姐！你真是好人！比我姐姐好多了！'},
    {speaker:'希尔维亚', text:'……你姐姐也是好人。'},
    {ch:'huke', speaker:'虎克', text:'我知道啦。她就是嘴巴不好。'},
    {text:'知姐莫若弟啊。'},
    {ch:'huke', speaker:'虎克', text:'姐姐你叫什么？'},
    {speaker:'希尔维亚', text:'希尔维亚。'},
    {ch:'huke', speaker:'虎克', text:'希尔维亚姐姐！我以后也要考魔法大学！到时候你还在吗？'},
    {text:'我比他大四岁。'},
    {speaker:'希尔维亚', text:'应该还在。'},
    {ch:'huke', speaker:'虎克', text:'那我去找你！'},
    {text:'他冲我挥了挥手，钻进人群，小小的背影一下子就被淹没了。', task:'lost_child'},
    {text:'我在原地站了一会儿。'},
    {text:'五六个银币，一个月来回一趟，要供一个女儿念书，还想再供一个儿子。'},
    {text:'诺艾儿说“考不好就要滚回乡下种地”的时候，语气平得像在念课本。她没说的是，她回去了，弟弟也就出不来了。'},
    {text:'所以她吃得那么省、睡得那么少，用写出茧的手翻图书馆借来的书。'},
    {text:'我原先只当她是拼命。'},
    {text:'她背着整个家，跑在了所有人的前面。'},
    {text:'回学校前，我拐进了一家书店。'},
    {text:'诺艾儿在啃的那本《高级魔法公式推导》是图书馆的，不能带回宿舍，她每天都得来回跑。'},
    {speaker:'希尔维亚', text:'这本多少钱？'},
    {speaker:'书店老板', text:'二十五银。'},
    {text:'够他们家攒小半年。对我来说，只是零花钱的零头。'},
    {speaker:'希尔维亚', text:'包起来。'},
    {text:'架子上还有一本《基础魔力感知训练》，是学院推荐的入学前教材，比乡下老师能教的系统得多。'},
    {speaker:'希尔维亚', text:'这本也要。'},
    {speaker:'书店老板', text:'五银。一共三十银。'},
    {text:'我没有选过生在公爵家，诺艾儿也没有选过生在格林镇，这笔账怎么比都没有意义。不过书这种东西，我给得起。', money:WalletEconomy.legacy(-30), love:'noelle', loveD:1, freeRoam:true}
  ]
};

// ----- JOURNEY -----
// ※ 旧版 s_turnpoint 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_jikan_arrive 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）


// ----- more childhood / youth -----
// ※「魔力初感 / 勇者之赐」旧版场景已删除：内容已并入 js/story.js 的 s_child_days（3年9月）

SCENES.s_tier1_story = {
  bgm:'sacred', bg:'bg-pick',
  lines:[
    {text:'世界静止了。窗帘凝固，虫鸣消失。'},
    {text:'「勇者之赐」——最高阶段首次提升。'},
    {text:'七个选项。未选者永久消失。'},
    {pickTier:1},
  ]
};

// ※ 旧版 s_alice_talk（爱丽丝念绘本）已删除：内容已并入 s_child_days（3年9月）

// ※ 旧版 s_micro 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

SCENES.s_beach = {
  bgm:'cheerful', bg:'bg-img-beach bg-beach', loc:'beach', phase:'academy',
  card:{vol:'第一卷', t:'第七章', s:'海与贝壳'},
  lines:[
    SCENE_CUT({ bg:'bg-img-academy-gate-court bg-school' }),
    ENTER('sylvia'),
    ENTER('beatrice'),
    NARR('期末考试结束的那天，整个学校像炸了锅。走廊里到处是拖着行李箱的学生，有人在欢呼，有人在痛哭（大概是挂科了），还有人当场在草坪上躺平，用一种“终于解脱了”的姿态仰望天空。'),
    NARR('我收拾好东西，背着包下了楼。门口，姐姐已经在等了。'),
    NARR('她靠在马车旁边，怀里抱着一个鼓鼓囊囊的包——目测塞了至少五件换洗衣服、三袋零食、一本没看完的冒险小说和一个不知道从哪搞来的贝壳风铃。'),
    TALK('beatrice', 'normal', '快快快！', { speaker:'贝阿特丽丝' }),
    NARR('她一看到我就蹦起来，像只被按住尾巴又松开的猫。'),
    TALK('beatrice', 'normal', '再不走就赶不上晚饭了！', { speaker:'贝阿特丽丝' }),
    NARR('她把包扔进车厢，回头又对身后的几个同学挥手。'),
    TALK('beatrice', 'normal', '暑假快乐！开学见！谁要是敢忘了给我写信就等着——', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '好了好了，上车吧。', { speaker:'希尔维亚' }),
    SCENE_CUT({ bg:'bg-plain' }),
    ENTER('sylvia'),
    ENTER('beatrice'),
    NARR('我钻进车厢，拉上门。姐姐已经占据了靠窗的位置，正把零食袋一字排开，像在布置某种阵地。'),
    TALK('beatrice', 'normal', '先吃哪个好呢……蜜饯还是肉干……不对，应该先吃果酱面包，趁新鲜——', { speaker:'贝阿特丽丝' }),
    TALK('beatrice', 'normal', '吃完了就睡觉。', { speaker:'贝阿特丽丝' }),
    NARR('马车启动了。校门渐渐远去，两旁的街道变成郊外的林荫路，再变成平坦的官道。'),
    NARR('姐姐咬着面包，忽然嘟囔了一句。'),
    TALK('beatrice', 'normal', '爱丽丝应该已经到别墅了吧……上周来信说好想我们。', { speaker:'贝阿特丽丝' }),
    NARR('她说这话的时候语气很随意。但手里面包的果酱掉在裙子上都没注意到。'),
    THINK('sylvia', '我看着窗外，没接话。说实话——我也有点想妹妹了。虽然不会像姐姐那样嚷出来就是了。'),
    NARR('姐姐靠着车窗睡着了，金色的头发散在肩上，嘴角还挂着刚才吃的果酱渍。她的睡姿极具个人特色——嘴微微张着，偶尔发出“嘿嘿”的傻笑，不知道梦到了什么。'),
    THINK('sylvia', '大概是梦到自己终于比我先升阶了吧。做梦嘛，什么都有可能。'),
    NARR('窗外的景色从麦田变成了沙丘，再变成一大片蔚蓝。海风顺着车帘缝隙钻进来，带着咸湿的腥气。'),
    SCENE_CUT({ bg:'bg-img-beach bg-beach', loc:'beach' }),
    ENTER('sylvia'),
    ENTER('beatrice'),
    NARR('到了。马车在别墅门前停稳的瞬间，姐姐“嗖”地弹了起来。'),
    TALK('beatrice', 'normal', '大海！！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '你口水擦一下。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '什么口水！贝阿特丽丝大人不会流口水的！', { speaker:'贝阿特丽丝' }),
    NARR('她飞快地背过身去擦了一把。'),
    ENTER('claude'),
    ENTER('sophia'),
    NARR('别墅门口站着三个人。父亲穿着难得一见的休闲衬衫，双手背在身后，表情还是那副“公爵大人微服私访”的架势——但他的目光在看到我们的瞬间就软了，嘴角的弧度压都压不下去。母亲站在旁边，笑着朝我们挥手。'),
    EXIT('claude'),
    ENTER('alice'),
    NARR('然后是妹妹。爱丽丝站在母亲身侧，白色的长发被海风轻轻吹起。她穿着浅蓝色的连衣裙，双手轻轻交叠在身前，表情是一贯的淡然——乖巧得像一幅画。看到我们下车，她的睫毛颤了一下。'),
    NARR('然后她走过来。步子不快不慢，节奏和平时一模一样，像是在走一段再普通不过的路。到了我面前，她停住。'),
    TALK('alice', 'normal', '……姐姐大人，路上辛苦了。', { speaker:'爱丽丝' }),
    NARR('语气轻轻的，客客气气的，标准的“维斯特利亚家三小姐问安”模式。然后她张开手臂，抱住了我。'),
    NARR('力气一点也不“客气”。她的额头埋进我的肩窝，手臂紧紧箍住我的腰，整个人像一块磁铁“咔”地吸了上来。'),
    NARR('很快。不是我的，是她的。隔着薄薄的夏装，一下一下，又急又密。半年没见了。她在领地等着，我和姐姐在学校。'),
    TALK('sylvia', 'normal', '……嗯，我回来了。', { speaker:'希尔维亚' }),
    NARR('我伸手摸了摸她的头发。她蹭了一下我的肩膀。'),
    NARR('双手重新交叠在身前。表情恢复淡然。像什么都没发生。'),
    EXIT('sophia'),
    NARR('她转向姐姐，重复了同样的流程。'),
    TALK('alice', 'normal', '贝阿特丽丝姐姐辛苦了。', { speaker:'爱丽丝' }),
    NARR('然后是同样深的拥抱。'),
    TALK('beatrice', 'normal', '想姐姐了吧！说！想了几次！', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……有一些。', { speaker:'爱丽丝' }),
    TALK('beatrice', 'normal', '什么叫一些！要说‘每天都想’！来，跟我念——', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……每天都想。', { speaker:'爱丽丝' }),
    TALK('beatrice', 'normal', '语气不对！要有感情！', { speaker:'贝阿特丽丝' }),
    NARR('妹妹放弃了挣扎，默默地把脸埋进姐姐怀里，像一只认命的小兔子。'),
    NARR('但我看到了。松开的瞬间，她的手指轻轻蜷了一下，像是在抓住最后一丝温度。然后那只手就放回了身侧，安安静静的。'),
    THINK('sylvia', '我说不好这是什么——对于一个十一岁的小女孩来说，想念姐姐是再正常不过的事。但总觉得，她的“想念”比一般的想念要重一些。重很多。'),
    SCENE_CUT({ bg:'bg-img-beach bg-beach' }),
    NARR('接下来几天，日子过得很悠闲。'),
    NARR('一切都很正常。除了一件事。姐姐每天傍晚都会消失。'),
    NARR('第一天我没留意。第二天发现她不在。第三天我专门看了时间——下午四点出门，六点回来。精准得像上下班打卡。'),
    NARR('关键是回来时的状态——头发是乱的，不像风吹的，倒像刚经历过一场剧烈运动。呼吸比平时快，脸颊泛红，额头沁着汗。'),
    NARR('手臂和小腿上有红印，像是磕碰或摩擦留下的。但她看起来很高兴。非常高兴。'),
    NARR('每次回来第一件事就是冲进洗手间照镜子，一边照一边傻笑，那表情——像是考试考了第一名又像是偷吃了一整盒蛋糕。'),
    NARR('然后把头发理好，换件衣服，若无其事出现在餐桌旁。'),
    SCENE_CUT({ bg:'bg-img-parlor bg-room' }),
    ENTER('beatrice'),
    TALK('beatrice', 'normal', '散步！海边风景好！', { speaker:'贝阿特丽丝' }),
    NARR('每次都是同一个借口。'),
    THINK('sylvia', '姐姐你散步能散出浑身红印和凌乱的头发？除非你散步的方式非常特别。'),
    SCENE_CUT({ bg:'bg-img-ownroom bg-room bg-night' }),
    ENTER('sylvia'),
    ENTER('alice'),
    NARR('第四天晚上，我敲了妹妹的房门。爱丽丝开门，手里还拿着书。看到是我，她侧身让开。'),
    TALK('sylvia', 'normal', '爱丽丝，你有没有注意到姐姐最近——', { speaker:'希尔维亚' }),
    TALK('alice', 'normal', '——每天四点到六点消失。回来时头发凌乱，呼吸加速，脸颊潮红，手臂和腿上有摩擦痕迹，但情绪高涨。', { speaker:'爱丽丝' }),
    NARR('她在床边坐下，双脚轻轻晃着。'),
    TALK('alice', 'normal', '……有注意到。', { speaker:'爱丽丝' }),
    NARR('我坐到她对面的椅子上。'),
    TALK('sylvia', 'normal', '你怎么看？', { speaker:'希尔维亚' }),
    NARR('然后歪了歪头，说出一句让我大脑当机的话。'),
    TALK('alice', 'normal', '……姐姐，可能有心上人了。', { speaker:'爱丽丝' }),
    TALK('alice', 'normal', '你想啊，', { speaker:'爱丽丝' }),
    NARR('妹妹的语气平淡得像在做数学推导。'),
    TALK('alice', 'normal', '每天固定时间消失，不想让人知道。回来时头发乱、呼吸快、脸上带红晕、还会照镜子傻笑。', { speaker:'爱丽丝' }),
    NARR('她掰着手指。'),
    TALK('alice', 'normal', '……这些特征加在一起，最符合的假设就是——在和某个人约会。', { speaker:'爱丽丝' }),
    THINK('sylvia', '我的脑子“嗡”了一声。姐姐？恋爱？'),
    THINK('sylvia', '那个出门“微服私行”能花掉不知道多少金币的贝阿特丽丝？那个连“我喜欢这个”都会用“贝阿特丽丝大人看上这个了”来表达的贝阿特丽丝？'),
    TALK('alice', 'normal', '……身上的红印，也许是……亲密接触留下的。', { speaker:'爱丽丝' }),
    TALK('sylvia', 'normal', '……所以，你觉得我们应该怎么办？', { speaker:'希尔维亚' }),
    TALK('alice', 'normal', '……跟踪。', { speaker:'爱丽丝' }),
    NARR('妹妹的回答干脆利落，毫无心理负担。'),
    TALK('alice', 'normal', '……明天下午，我们跟去看看。', { speaker:'爱丽丝' }),
    NARR('她抬起头，蓝色的眼睛里有一点光。'),
    TALK('alice', 'normal', '……姐姐大人放心，我会帮忙的。', { speaker:'爱丽丝' }),
    NARR('说完就低头继续看书了，一副“事情就这么定了”的淡然模样。'),
    SCENE_CUT({ bg:'bg-img-hallway bg-hall bg-night' }),
    ENTER('sylvia'),
    NARR('我走出房间，关上门。站在走廊里，脑子一团浆糊。'),
    THINK('sylvia', '别想了。明天跟踪就知道了。'),
    SCENE_CUT({ bg:'bg-img-town bg-town' }),
    ENTER('sylvia'),
    ENTER('alice'),
    NARR('我和妹妹提前在别墅附近的小巷蹲点。'),
    NARR('这片海滨小镇不大，街道弯弯曲曲，两旁是白墙红顶的矮房子，晒衣绳横七竖八拉在头顶，绳上晾的衣裳像一面面投降的旗帜。'),
    ENTER('beatrice'),
    NARR('姐姐出了后门。'),
    NARR('宽松罩衫，头发扎成马尾，步伐轻快——以及频繁回头。'),
    NARR('这就是第一个反常点。贝阿特丽丝·维斯特利亚，全王国最不懂“低调”两个字怎么写的女人，此刻像一只偷了鱼的猫，每走几步就回头张望。'),
    NARR('她甚至在一个路口假装看路边的花，余光往后瞟。'),
    THINK('sylvia', '如果这是在和人约会……那她对这件事的重视程度远超我的想象。'),
    NARR('穿过一条干货街，经过一家面包店，转进一条更窄的巷子——'),
    NARR('然后姐姐在一个拐角前停下了。我也立刻停住，贴着墙壁。'),
    NARR('她在那边，我在这边。中间隔了一面墙。我看不到她，但只要探头出去，她一定能看到我——'),
    EXIT('beatrice'),
    NARR('然后我听到了脚步声。折返的脚步声。她在回头看。'),
    NARR('这条巷子太窄，两侧全是墙，没有门洞，没有凹处，连只猫都藏不住。我的身体僵住了。'),
    NARR('就在脚步声越来越近的时候——一只手抓住了我的手腕。力气不大，但果断得不像话。然后是一股风。'),
    NARR('是爱丽丝的风魔法。一股柔和却精准的气流裹住我，干脆利落地把我整个人往侧面一拉——'),
    NARR('后背撞上木头。是一家店的招牌。大号的，立在巷壁根处，和墙之间刚好形成一个能挤下两个人的三角空间。'),
    NARR('妹妹已经贴在里面了。她一只手拉着我的手腕，一只手按在招牌上保持平衡，整个人小小的，安安静静的，连呼吸都压到了最低。我被她拉进来的时候重心不稳，身体前倾——'),
    NARR('她的脸就在眼前。很近。近到能看清她睫毛的弧度。蓝色的眼睛在阴影里亮得惊人。嘴唇因为刚才的紧张微微抿着，带着一点水光——'),
    NARR('然后走远了。姐姐没有发现。我松了一口气。'),
    TALK('alice', 'normal', '“……没事了，姐姐大人。”妹妹轻声说。', { speaker:'爱丽丝' }),
    NARR('我从惊险中回过神来——差一点就被发现了。妹妹的反应太快了，风魔法的力道和方向精准得离谱，刚好够把我拉进来又不至于撞伤。'),
    TALK('alice', 'normal', '……这边。', { speaker:'爱丽丝' }),
    NARR('我还没来得及问出口，妹妹已经拉着我的手猫腰钻出去了。'),
    TALK('alice', 'normal', '……快走，姐姐大人。不然跟丢了。', { speaker:'爱丽丝' }),
    NARR('她的脚步轻快而确定地拐进另一条小巷，连犹豫都没有。'),
    SCENE_CUT({ bg:'bg-img-beach bg-beach', loc:'beach' }),
    NARR('穿过小镇东区，绕过码头边一排废弃仓库，我们来到了一片偏僻的海滩。礁石很多，水也深，没什么人。'),
    ENTER('beatrice'),
    NARR('姐姐站在礁石旁边。和她站在一起的不是什么“心上人”。是一个老奶奶。'),
    NARR('皮肤晒得黑黢黢，满头银发扎在脑后，精瘦，穿着渔民的短衫麻裤。看年纪少说六十往上。'),
    NARR('她看着姐姐，说了句什么。姐姐点了点头。然后脱掉了外面的罩衫——里面穿着泳衣——跟着老奶奶走进了水里。'),
    NARR('水没过脚踝，膝盖，腰——姐姐明显紧张得要命，身体僵得像一块木板。老奶奶扶着她的背，慢慢引导。'),
    {speaker:'老奶奶', text:'趴下来——手伸直——不要怕，我托着——'},
    NARR('姐姐深吸一口气，把脸埋进水里。扑腾了两下。呛了。'),
    TALK('beatrice', 'normal', '咳咳咳——好咸！！', { speaker:'贝阿特丽丝' }),
    {speaker:'老奶奶', text:'慢慢来。再来一次。'},
    {speaker:'老奶奶', text:'腿伸直！别蜷！'},
    TALK('beatrice', 'normal', '知、知道了！', { speaker:'贝阿特丽丝' }),
    ENTER('sylvia'),
    ENTER('alice'),
    THINK('sylvia', '姐姐不会游泳。我之前居然完全不知道。'),
    THINK('sylvia', '仔细想想，每年来海边她确实从来没下过深水。但她总有各种理由——“贝阿特丽丝大人今天的任务是巡视海滩”“要保持战斗状态随时保护妹妹们”“盐水对头发不好”——理由五花八门，花样百出，我竟然一次都没怀疑过。'),
    THINK('sylvia', '贝阿特丽丝·维斯特利亚，十五岁，火系中级魔法师，自封“妹妹保镖”。找了个渔村老奶奶当教练，偷偷学游泳。身上的红印是礁石磕的。头发乱是泡了海水。呼吸快是体力消耗。'),
    THINK('sylvia', '而照镜子傻笑——大概是觉得自己又进步了一点。'),
    THINK('sylvia', '不是约会。不是心上人。是这个笨蛋在学游泳。'),
    TALK('alice', 'normal', '……原来如此。', { speaker:'爱丽丝' }),
    NARR('我看了她一眼。她的嘴角弯着，像是松了一口气，又像是觉得有趣。'),
    TALK('alice', 'normal', '……不是约会呢。', { speaker:'爱丽丝' }),
    TALK('sylvia', 'normal', '嗯。', { speaker:'希尔维亚' }),
    TALK('alice', 'normal', '……太好了。', { speaker:'爱丽丝' }),
    TALK('sylvia', 'normal', '什么？', { speaker:'希尔维亚' }),
    TALK('alice', 'normal', '……没什么。……不过，她为什么要瞒着我们学呢？', { speaker:'爱丽丝' }),
    TALK('sylvia', 'normal', '也许是面子——', { speaker:'希尔维亚' }),
    NARR('“砰！！”一团火球从头顶飞过，砸在身后的礁石上，炸开一片火星。热浪扑面。我本能地拉着妹妹后退一步。'),
    TALK('beatrice', 'normal', '谁在那儿！！给我出来！！', { speaker:'贝阿特丽丝' }),
    NARR('姐姐湿淋淋地站在齐腰深的海水里，一只手举着还在冒烟的火焰，另一只手叉着腰。金发贴在脸上，肩上挂着一条海藻，泳衣上沾满了沙子，膝盖红了一片。'),
    NARR('就像一只刚掉进水里、还在炸毛的猫。但眼神是认真的。认真得要命。'),
    NARR('我从礁石后面站了起来。妹妹跟在后面。姐姐看清是我们的那一刻，手里的火“噗”地灭了。'),
    TALK('beatrice', 'normal', '你——你们——你们怎么——多久了——看了多少——', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '全看了。', { speaker:'希尔维亚' }),
    NARR('她的脸从脖子开始红，一路烧到耳尖。'),
    TALK('beatrice', 'normal', '你、你们怎么找到这里的！！我很小心了！！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '每天同一时间消失同一时间回来，身上一样的痕迹。', { speaker:'希尔维亚' }),
    TALK('alice', 'normal', '……而且姐姐没换过路线。', { speaker:'爱丽丝' }),
    TALK('beatrice', 'normal', '哼、哼！看到就看到了！', { speaker:'贝阿特丽丝' }),
    TALK('beatrice', 'normal', '我只是觉得游泳是贵族基本功！很正常！没什么——', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '是很正常。那为什么要瞒着？', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '才不是瞒着！我只是……只是不想让你们担心！万一呛水什么的——虽然确实呛了不少次但那不重要——而且万一学了半天还是不会那也太丢人了——总之我就是为了——', { speaker:'贝阿特丽丝' }),
    NARR('她越说越急，手在空中乱比画。'),
    TALK('beatrice', 'normal', '——就是为了能自己潜到深水区嘛！那边的礁石缝里有月虹螺！！我想亲手捞上来给爱丽丝做入学礼物！！买的谁不会买啊我就是想亲手——', { speaker:'贝阿特丽丝' }),
    NARR('话说到一半。她愣住了。嘴还张着，但声音没了。'),
    NARR('空气安静得只剩海浪声。她慢慢地合上嘴，表情从激动变成了茫然，又从茫然变成了恐慌——'),
    THINK('sylvia', '……全部都说出来了呢。'),
    NARR('我看了妹妹一眼。妹妹也看着姐姐，蓝色的眼睛一眨不眨。'),
    TALK('alice', 'normal', '……所以，是给我的。', { speaker:'爱丽丝' }),
    NARR('她没有在问。'),
    TALK('beatrice', 'normal', '我……那个……你别、你别管了……反正都说了……', { speaker:'贝阿特丽丝' }),
    NARR('她低下头，湿漉漉的金发遮住了半张脸。'),
    TALK('beatrice', 'normal', '……本来想在你入学那天给你惊喜的。', { speaker:'贝阿特丽丝', bgm:'romantic', stage:{ cam:'bust' } }),
    NARR('声音忽然变得很小。完全不像平时那个大嗓门的姐姐。'),
    TALK('beatrice', 'normal', '买的东西谁不会买啊……我想亲手从海底捞上来，亲手做成饰品……这样才有诚意嘛……', { speaker:'贝阿特丽丝' }),
    NARR('她的肩膀缩了下去。'),
    TALK('beatrice', 'normal', '结果我连游泳都不会。', { speaker:'贝阿特丽丝' }),
    NARR('声音越来越轻。'),
    TALK('beatrice', 'normal', '练了快一个星期，连深水区的边都摸不到。每天被老渔婆骂，姿势全是错的，呛了不知道多少口海水，膝盖磕得全是印子——', { speaker:'贝阿特丽丝' }),
    NARR('她抬起手臂看了看上面的红印，又放下了。'),
    TALK('beatrice', 'normal', '……我是不是很笨？', { speaker:'贝阿特丽丝' }),
    NARR('她抬起头。眼睛红红的。'),
    NARR('那个总是叉着腰的大姐姐。自称“大人”的大姐姐。动不动就宣言“贝阿特丽丝要保护你们”的大姐姐。'),
    NARR('此刻站在齐腰的海水里。浑身湿透。头发乱糟糟。肩膀上挂着海藻。膝盖上全是礁石的印子。眼眶含着泪，嘴唇在发抖。'),
    TALK('beatrice', 'normal', '连给妹妹准备个入学礼物都做不好……', { speaker:'贝阿特丽丝' }),
    NARR('她吸了吸鼻子，使劲忍。'),
    TALK('beatrice', 'normal', '明明是姐姐……', { speaker:'贝阿特丽丝' }),
    NARR('声音哑了。'),
    TALK('beatrice', 'normal', '……什么都做不好。', { speaker:'贝阿特丽丝', stage:{ cam:'closeup' } }),
    THINK('sylvia', '我的胸口被狠狠撞了一下。——笨死了。这个笨蛋。', { cam:'full' }),
    THINK('sylvia', '明明可以去最好的珠宝店，买最贵的月虹螺饰品，附赠包装和证书和鉴定报告。但她偏不。她要自己学游泳。自己去捞。自己做。就因为“亲手的才有诚意”。'),
    THINK('sylvia', '而且不让任何人知道。就怕我们看到她笨拙的、狼狈的、不够完美的样子。'),
    THINK('sylvia', '你那个笨拙的、狼狈的、在水里扑腾得像鸭子一样的样子。恰恰是最让人心疼的样子啊。——可恶，眼睛有点酸。'),
    NARR('我走进水里。海水凉凉的，一路没到腰间。'),
    TALK('sylvia', 'normal', '你确实挺笨的。', { speaker:'希尔维亚' }),
    NARR('她瘪了瘪嘴。'),
    TALK('sylvia', 'normal', '出门逛一趟，花的钱够买半条街。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '那是大方！！不是笨！！', { speaker:'贝阿特丽丝' }),
    NARR('她越来越委屈，眼泪在眼眶里打转。'),
    TALK('sylvia', 'normal', '但是——', { speaker:'希尔维亚' }),
    NARR('我伸手，把她肩上那条海藻拿掉了。'),
    TALK('sylvia', 'normal', '——这种笨蛋姐姐，就是全天下最让人喜欢的姐姐。', { speaker:'希尔维亚' }),
    NARR('她愣住了。我感觉到旁边多了一个人。'),
    NARR('妹妹不知道什么时候也走进了水里，浅蓝色的裙摆在海面上漾开，像一朵花。她走到姐姐面前，仰起头。十一岁的小女孩，站在齐腰的海水里，仰着脸看十五岁的姐姐。'),
    TALK('alice', 'normal', '……贝阿特丽丝姐姐。', { speaker:'爱丽丝' }),
    TALK('beatrice', 'normal', '什、什么……', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……谢谢。', { speaker:'爱丽丝', stage:{ cam:'bust' } }),
    NARR('很轻的两个字。'),
    TALK('alice', 'normal', '……不管最后做不做得出来，谢谢你想为我做这些。', { speaker:'爱丽丝' }),
    NARR('她伸出手，握住姐姐的手。'),
    TALK('alice', 'normal', '……但是比起礼物——', { speaker:'爱丽丝' }),
    NARR('她顿了顿。'),
    TALK('alice', 'normal', '……我更想和姐姐们一起待着。', { speaker:'爱丽丝' }),
    TALK('alice', 'normal', '一起捞贝壳也好。一起呛水也好。一起被老奶奶骂也好。', { speaker:'爱丽丝' }),
    TALK('alice', 'normal', '……只要是一起的，就是最好的礼物。', { speaker:'爱丽丝' }),
    NARR('然后嘴巴一瘪，眼泪终于掉下来了。', { cam:'full' }),
    TALK('beatrice', 'normal', '你们两个——你们两个——', { speaker:'贝阿特丽丝' }),
    NARR('她一把把我和妹妹搂进怀里。'),
    NARR('湿淋淋的、咸兮兮的、黏糊糊的拥抱。'),
    TALK('beatrice', 'normal', '明明说好了要给惊喜的！！全被你们搅和了！！讨厌！！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '是你自己说漏嘴的。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '那是因为你们套话！！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '没人套你，你嘴太松了。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '希尔维亚！！你能不能不要在我哭的时候拆台！！', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……不能。这是妹妹的职责。', { speaker:'爱丽丝' }),
    TALK('beatrice', 'normal', '爱丽丝你也！！', { speaker:'贝阿特丽丝' }),
    NARR('她抱了好久才松手，使劲擦眼睛。深吸一口气。'),
    TALK('beatrice', 'normal', '好！', { speaker:'贝阿特丽丝' }),
    NARR('叉着腰——虽然眼睛还红着，但那个熟悉的气势回来了。'),
    TALK('beatrice', 'normal', '既然都知道了！那就一起捞！三个人总比一个人快！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '我可以用冰魔法在水下开路。', { speaker:'希尔维亚' }),
    TALK('alice', 'normal', '……我可以用风魔法辅助呼吸。', { speaker:'爱丽丝' }),
    NARR('姐姐眨了眨眼。'),
    TALK('beatrice', 'normal', '你们两个作弊了吧？？', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '论作弊，不会游泳硬要潜深水区的那个人赢了。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '那不叫作弊！那叫——', { speaker:'贝阿特丽丝' }),
    NARR('她想了想。'),
    TALK('beatrice', 'normal', '——爱的力量！！', { speaker:'贝阿特丽丝' }),
    NARR('我和妹妹同时沉默了。老奶奶在岸上摇头，嘟囔了一句“城里人真会整”，拿起鱼竿走了。'),
    NARR('接下来一个小时，我们在礁石区折腾得天翻地覆。'),
    NARR('姐姐在浅水区负责搜索——她的水平只够在这个深度存活，火魔法也派不上用场，但热情足以弥补一切技术缺陷。每找到一颗贝壳就像发现了金矿，举过头顶大喊。'),
    NARR('我用冰魔法在中水区开路，把海水分出临时通道，沿礁石缝隙搜索。'),
    NARR('妹妹用风魔法维持一个小型气旋，帮我们把找到的贝壳归拢到岸边。'),
    NARR('月虹螺确实漂亮。拇指盖大小，壳面有天然虹彩，不同角度折射出蓝、紫、粉、金的光泽，像一小段晚霞凝固在了螺壳里。一共找了十二颗。'),
    TALK('beatrice', 'normal', '够了够了！回去做饰品！', { speaker:'贝阿特丽丝' }),
    SCENE_CUT({ bg:'bg-img-beach bg-beach' }),
    ENTER('sylvia'),
    ENTER('alice'),
    ENTER('beatrice'),
    NARR('回别墅的路上，太阳快落山了。天边是大片的橘红和紫色，海面被染成金色。姐姐走在最前面哼着不成调的歌。妹妹走在我旁边，裙摆还湿着。'),
    TALK('alice', 'normal', '……姐姐大人。', { speaker:'爱丽丝' }),
    TALK('sylvia', 'normal', '嗯？', { speaker:'希尔维亚' }),
    TALK('alice', 'normal', '……今天很开心。', { speaker:'爱丽丝' }),
    TALK('sylvia', 'normal', '嗯，我也。', { speaker:'希尔维亚' }),
    NARR('她安静了一会儿。'),
    TALK('alice', 'normal', '……比收到任何礼物都开心。', { speaker:'爱丽丝' }),
    NARR('这句话说得很轻，差点被海风吹散。但我听到了。'),
    SCENE_CUT({ bg:'bg-img-parlor bg-room bg-night' }),
    ENTER('sylvia'),
    ENTER('alice'),
    ENTER('beatrice'),
    ENTER('sophia'),
    NARR('晚上，窝在客厅大桌前做饰品。母亲提供了工具——细绳、银丝、小钻头，还有一套精巧的手工器具。清洗、打磨、穿孔、编绳。'),
    EXIT('sophia'),
    NARR('姐姐也要参加制作——但经集体投票，精细活由我和妹妹负责，姐姐被分配到“挑选和打磨”环节。'),
    TALK('beatrice', 'normal', '什么意思！！我的手很巧的！！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '上次编花环你把自己手指缠在一起了。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '那是花茎太滑！！', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……姐姐可以负责最重要的部分。', { speaker:'爱丽丝' }),
    TALK('beatrice', 'normal', '什么！', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……选贝壳。', { speaker:'爱丽丝' }),
    TALK('beatrice', 'normal', '——好吧。', { speaker:'贝阿特丽丝' }),
    NARR('姐姐被安抚了。她趴在桌前，把十二颗月虹螺按颜色排成一排，嘴里念念有词。'),
    TALK('beatrice', 'normal', '这颗偏蓝的配爱丽丝……这颗偏红的是我的……这颗最亮的给希尔维亚……不对，最亮的应该给爱丽丝……啊啊啊好难选！！', { speaker:'贝阿特丽丝' }),
    NARR('我们前后忙了两个小时，最后做成了三件——'),
    NARR('我做了一枚胸针。最漂亮的一颗月虹螺镶在银丝框架里，打磨得干净。'),
    NARR('妹妹做了一对耳坠。两颗大小相近的螺壳，细银链串起，小巧精致。'),
    NARR('姐姐做了一条手链。她坚持自己动手——虽然过程中把银丝拧断了两次、被钻头扎了一下手指、贝壳差点磨碎了一颗——但最后确实完成了。'),
    NARR('手链粗犷了点，银丝编得不算均匀，但贝壳的排列顺序是精心挑选的，从暖色到冷色依次渐变，尾端还用细绳打了一个歪歪扭扭的蝴蝶结。'),
    TALK('beatrice', 'normal', '完成！！怎么样！贝阿特丽丝大人亲手制作！限量一条！', { speaker:'贝阿特丽丝' }),
    TALK('sylvia', 'normal', '蝴蝶结歪了。', { speaker:'希尔维亚' }),
    TALK('beatrice', 'normal', '那是设计！！不对称美学！！', { speaker:'贝阿特丽丝' }),
    NARR('灯光下，月虹螺的虹彩流转。三件饰品摆在桌上，各有各的好看。'),
    NARR('然后妹妹做了一件事。她没把耳坠留给自己。一只递给姐姐，一只递给我。'),
    TALK('alice', 'normal', '……给你们。', { speaker:'爱丽丝' }),
    TALK('beatrice', 'normal', '诶？你做的啊，你戴！', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……一人一只。分开戴，但还是一对。', { speaker:'爱丽丝' }),
    TALK('sylvia', 'normal', '那你呢？', { speaker:'希尔维亚' }),
    NARR('她从口袋里掏出一样东西。不是月虹螺。是前几天在沙滩上随手捡的、最普通的白色碎贝壳，不知道什么时候已经用细线串成了一条简单的手绳。'),
    NARR('她绑在手腕上，举起来给我们看。朴素的白色碎片，在灯光下没有虹彩，也没有光泽。'),
    TALK('alice', 'normal', '……这个就好。', { speaker:'爱丽丝' }),
    TALK('sylvia', 'normal', '为什么？', { speaker:'希尔维亚' }),
    TALK('alice', 'normal', '……因为是和姐姐们一起捡的。', { speaker:'爱丽丝' }),
    NARR('她看着手腕上的碎贝壳。'),
    TALK('alice', 'normal', '……所以比什么都贵重。', { speaker:'爱丽丝' }),
    NARR('姐姐的眼眶又红了。'),
    TALK('beatrice', 'normal', '你——你这个——', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……别哭。', { speaker:'爱丽丝' }),
    TALK('beatrice', 'normal', '谁哭了！！是风！！', { speaker:'贝阿特丽丝' }),
    TALK('alice', 'normal', '……屋里没风。', { speaker:'爱丽丝' }),
    NARR('姐姐拿起自己做的手链，一把系在妹妹另一只手腕上。', { cam:{ mode:'bust', target:'beatrice' } }),
    NARR('动作粗暴。蝴蝶结歪得更厉害了。'),
    TALK('beatrice', 'normal', '这是贝阿特丽丝大人亲手做的！！限量版！！给你了！！不许退货！！', { speaker:'贝阿特丽丝' }),
    NARR('妹妹低头看了看手腕上那条不太均匀的手链。贝壳的虹彩在灯光下轻轻流转，和另一只手腕上朴素的白色碎贝壳并排着。', { cam:{ mode:'closeup', target:'alice' } }),
    TALK('alice', 'normal', '……谢谢姐姐。', { speaker:'爱丽丝' }),
    NARR('声音很轻。但笑容很真。', { cam:'full' }),
    NARR('我把耳坠别在衣领上。姐姐也把她那只别上了。然后我拿起自己做的胸针，递给妹妹。'),
    TALK('sylvia', 'normal', '这个也给你。', { speaker:'希尔维亚' }),
    TALK('alice', 'normal', '……可是——', { speaker:'爱丽丝' }),
    TALK('sylvia', 'normal', '入学礼物。', { speaker:'希尔维亚' }),
    NARR('妹妹接过去，蓝色的眼睛看着我。'),
    TALK('alice', 'normal', '……姐姐大人也是。', { speaker:'爱丽丝' }),
    NARR('她把胸针别在裙子上，小小的月虹螺在她胸口折射出一小片彩虹。'),
    NARR('然后她抬起两只手腕——左边是姐姐的手链，右边是自己的碎贝壳手绳，胸口是我的胸针。'),
    TALK('alice', 'normal', '……都是宝贝。', { speaker:'爱丽丝' }),
    SCENE_CUT({ bg:'bg-img-ownroom bg-room bg-night' }),
    NARR('那天晚上，我躺在床上，看着存进冰晶宫殿的画面。'),
    NARR('姐姐在水里呛到咳嗽的狼狈样。'),
    NARR('姐姐说漏嘴后手足无措的表情。'),
    NARR('姐姐哭着说“什么都做不好”时颤抖的嘴唇。'),
    NARR('妹妹说“只要是一起的就是最好的礼物”时的侧脸。'),
    NARR('还有——妹妹在招牌后面和我贴得很近时，睫毛投在脸上的阴影。'),
    THINK('sylvia', '我不知道为什么那时下意识保存了这一帧。大概是光线好吧。'),
    NARR('每一帧都清清楚楚。我退出宫殿，翻了个身。'),
    NARR('衣领上的耳坠硌了一下锁骨。好像不疼。倒是心里不知哪油然而生出一股愉悦。'),
    NARR('十三岁的暑假。大海、贝壳、笨得可爱的姐姐、和太过聪明的妹妹。'),
    {...NARR('真好。'), ach:'shell_gift', love:'beatrice', loveD:1},
    {do:()=>love('alice',1)},
    {item:{id:'shell_pin', name:'月虹螺胸针', icon:'shell', desc:'三姐妹一起捞的。'}, freeRoam:true}
  ]
};

// ※ 旧版 s_star_festival 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_tree 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_helena 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_ajun 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// 初遇艾诺（第二章 同龄人：冰系课堂基本课 → 艾诺门口拦住）
// ※ 旧版 s_aino_meet 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// 与艾诺比试（第四章 距离：冰墙术 → 花坊 → 食堂 → 比试）
// ※ 旧版 s_aino_sparring 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// ※ 旧版 s_black_name 已删除（与 js/story.js 中的新版重复，新版会覆盖旧版）

// endings
SCENES.s_ending_menu = {
  bgm:'emotional', bg:'bg-ending',
  lines:[
    {text:'风雪暂歇，一路走来的点滴在冰晶宫殿中静静映照。'},
    {
      do:()=>{
        if(typeof window !== 'undefined' && window.RaisingHub && typeof window.RaisingHub.showEndingScreen === 'function'){
          try { window.RaisingHub.showEndingScreen(); } catch(e){ console.error('RaisingHub.showEndingScreen', e); }
        }
      },
      freeRoam:true
    }
  ]
};

// ========== STORY CMD FROM ROAM ==========
function tryStoryAction(){
  // first word now auto-triggers via checkStoryGates
  if(S.phase==='academy' && (S.love.noelle||0)>=1 && !flag('unlocked_clock')){
    flag('unlocked_clock',1); LOCS.clocktower.unlock=true; LOCS.flowerhouse.unlock=true; LOCS.memorial.unlock=true;
  }
  if(S.phase==='journey' && S.loc==='road' && !flag('arrived_jikan') && S.dayCount>0){
    // arrived_jikan now auto-triggers via checkStoryGates
  }
  return false;
}

// story hooks after ambient freeRoam is fine via tryStoryAction on map/actions
var _enterLocRaw = enterLoc;
enterLoc = function(id){
  _enterLocRaw(id);
  // delay story so egg/ambient playLines can start first; only if still free
  setTimeout(()=>{
    if(S.freeRoam && !typing && !awaitingChoice) tryStoryAction();
  }, 200);
};

// ========== TITLE / BOOT ==========
let _defaultLetterSceneHTML = null;
function captureDefaultLetterDemo(){
  if(_defaultLetterSceneHTML !== null) return;
  const demo = $('letter-demo');
  const sc = demo && demo.querySelector('.letter-scene');
  if(sc) _defaultLetterSceneHTML = sc.innerHTML;
}
function restoreDefaultLetterDemo(){
  const demo = $('letter-demo');
  const sc = demo && demo.querySelector('.letter-scene');
  if(sc && _defaultLetterSceneHTML !== null){
    sc.innerHTML = _defaultLetterSceneHTML;
  }
}
function openLetterDemo(opts){
  const demo=$('letter-demo');
  if(!demo) return false;
  closeHudMoreDrawer();
  captureDefaultLetterDemo();
  if(opts && opts.restoreDefault){
    restoreDefaultLetterDemo();
  }
  demo.classList.remove('hidden','playing','revealed');
  demo.setAttribute('aria-hidden','false');
  // 强制回流，让每次从标题页打开时都能从封蜡完整重播。
  void demo.offsetWidth;
  demo.classList.add('playing');
  sfx('wax_seal');
  return true;
}
function revealLetterDemo(){
  const demo=$('letter-demo');
  if(!demo || demo.classList.contains('hidden')) return false;
  demo.classList.remove('playing');
  demo.classList.add('revealed');
  return true;
}
function closeLetterDemo(){
  const demo=$('letter-demo');
  if(!demo) return false;
  const wasOpen = !demo.classList.contains('hidden');
  demo.classList.add('hidden');
  demo.classList.remove('playing','revealed');
  demo.setAttribute('aria-hidden','true');
  if(wasOpen) sfx('letter_fold');
  const btn=$('btn-letter-test');
  const ts=$('title-screen');
  if(btn && ts && !ts.classList.contains('hidden') && typeof btn.focus==='function') btn.focus();
  return true;
}
function bindLetterDemo(){
  const demo=$('letter-demo');
  const openBtn=$('btn-letter-test');
  const closeBtn=$('letter-close');
  if(!demo || !openBtn || !closeBtn) return;
  captureDefaultLetterDemo();

  openBtn.onclick=()=>openLetterDemo({ restoreDefault: true });
  closeBtn.onclick=e=>{
    if(e && typeof e.stopPropagation==='function') e.stopPropagation();
    closeLetterDemo();
  };
  demo.onclick=e=>{
    if(e.target.closest && e.target.closest('#letter-close')) return;
    if(demo.classList.contains('revealed')) closeLetterDemo();
    else revealLetterDemo();
  };
  demo.addEventListener('animationend',e=>{
    if(e.animationName==='letter-paper-rise') revealLetterDemo();
  });
}
bindLetterDemo();

function newGame(){
  stageLoadPending = false;
  S=baseState();
  if(typeof window !== 'undefined') window.S = S;
  roamDialogActive = false;
  BACKLOG_LOG.length = 0;
  closeHudMoreDrawer();
  setPov(false);
  setAwaitingChoiceUI(false);
  setDialogHidden(false);
  show('loc-bar', 0);
  if(cgActive || isOverlayVisible('cg-screen')) cgHide(true);
  const cd=$('card'); if(cd){ cd.onclick=null; show(cd,0); }
  document.body.classList.remove('ai-drawer-open', 'roam', 'roam-dialog');
  $('portraits')?.classList.remove('roam-npc');
  S.season = seasonOf(S.month);
  if(typeof VNUx!=='undefined'&&VNUx.clearBacklog) VNUx.clearBacklog();
  bgmLoc = null;
  bgmOverlayStack = [];
  sceneBgmType = null;
  bgmGroupIdx = {};
  syncLocUnlocksForState();
  syncStageChromeMode();
  syncRaisingHubSafe();
  bgmUnlock(); // 用户点击开始 → 解锁音频
  uiShow();
  show('title-screen',0); show('game-screen',1);
  runScene('s_start');
}
function continueGame(){
  if(!load()){ toast('没有存档'); sfx('bad'); return; }
  if(typeof window !== 'undefined') window.S = S;
  currentScene = null;
  storyChain = null;
  roamDialogActive = false;
  closeHudMoreDrawer();
  setPov(false);
  setAwaitingChoiceUI(false);
  if(cgActive || isOverlayVisible('cg-screen')) cgHide(true);
  const cd=$('card'); if(cd){ cd.onclick=null; show(cd,0); }
  document.body.classList.remove('ai-drawer-open', 'roam', 'roam-dialog');
  $('portraits')?.classList.remove('roam-npc');
  bgmUnlock(); // 用户点击继续 → 解锁音频
  bgmLoc = null;
  bgmOverlayStack = [];
  sceneBgmType = null;
  syncLocUnlocksForState();
  const preHideRoamDialog = shouldPreHideDialogOnRoamLoad();
  if(preHideRoamDialog){
    document.body.classList.add('roam');
    setDialogHidden(true);
  } else {
    setDialogHidden(false);
  }
  uiShow();
  show('title-screen',0); show('game-screen',1);
  spawnCardExitVeil();
  updateHUD();
  syncStageChromeMode();
  if(S.freeRoam) updateLocBar();
  else show('loc-bar', 0);
  syncRaisingHubSafe();
  // 先恢复被刷新中断的剧情；旧存档则重新检查并补播已到期剧情。
  if(resumePendingStories()) return;
  if(checkStoryGates()) return;
  if(S.freeRoam) enterFreeRoam({ restoreLoc: true, deferGreeting: true });
  else {
    updateLocBar();
    playLines([{text:`（读取存档）${dateStr()} · ${LOCS[S.loc]?.name||''}`, freeRoam:true}], null, { roamDialog: true });
  }
}

function syncMuteBtn(){
  const btn = document.getElementById('btn-mute');
  if(!btn) return;
  const isM = isMuted();
  const playing = bgmIsActuallyPlaying();
  const label = isM ? '已静音（点击开启声音）' : playing ? '音乐播放中（点击静音）' :
    bgmButtonNeedsWake() ? '音乐未播放（点击播放）' : '音乐未播放（点击静音）';
  btn.classList.toggle('is-muted', isM);
  btn.setAttribute('aria-pressed', String(isM));
  btn.setAttribute('aria-label', label);
  btn.setAttribute('data-indie-tip', label);
  // 待播放显示喇叭轮廓，起播后显示声波，静音沿用带叉图标。
  const waves = btn.querySelector('.ico-sound-on path');
  if(waves) waves.style.display = playing ? '' : 'none';
}

function handleBgmButtonClick(btn){
  const wake = btn === bgmWakeButton || bgmButtonNeedsWake();
  bgmWakeButton = null;
  if(isMuted()){
    setMuted(false);
  } else if(wake){
    bgmUserPausedTitle = false;
    bgmUnlock();
  } else {
    setMuted(true);
    return;
  }
  sfx('glass_tap');
}

$('btn-new').onclick=()=>{ sfx('title_start'); newGame(); };
$('btn-continue').onclick=()=>{ sfx('title_start'); continueGame(); };
if($('v3-prism-start')){
  $('v3-prism-start').onclick=()=>{
    const bn = $('btn-new');
    if(bn && typeof bn.click === 'function') bn.click();
    else { sfx('title_start'); newGame(); }
  };
}
if($('btn-title-settings')){
  $('btn-title-settings').onclick=()=>{
    if(typeof window !== 'undefined' && window.TitleDirector && typeof window.TitleDirector.openSettingsMode === 'function'){
      window.TitleDirector.openSettingsMode();
    } else if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.openPrefsModal === 'function'){
      window.VNUx.openPrefsModal();
    } else {
      sfx('modal_open');
      openPanel('settings');
    }
  };
}
function returnToTitle(opts){
  opts = opts || {};
  cancelStagePause();
  ++lineGen;
  resetDialogAdvanceState();
  if(typeof window!=='undefined'&&window.VoiceEngine&&typeof window.VoiceEngine.stop==='function') window.VoiceEngine.stop({ reason: 'return_title', clearCurrent: true });
  save();
  roamDialogActive = false;
  closeHudMoreDrawer();
  setWalletPanelOpen(false);
  setPov(false);
  setAwaitingChoiceUI(false);
  setDialogHidden(false);
  show('loc-bar', 0);
  if(cgActive || isOverlayVisible('cg-screen')) cgHide(true);
  const cd=$('card'); if(cd){ cd.onclick=null; show(cd,0); }
  if(typeof AIChatPanel !== 'undefined' && AIChatPanel.closeDrawer) AIChatPanel.closeDrawer({ wipePending: true });
  if(typeof CombatEngine !== 'undefined' && CombatEngine.exitBattle) CombatEngine.exitBattle(false, { silent: true });
  if(typeof window !== 'undefined' && window.RaisingHub){
    try {
      if(typeof window.RaisingHub.closeAllModals === 'function') window.RaisingHub.closeAllModals();
      if(typeof window.RaisingHub.closeSchedulePlanner === 'function') window.RaisingHub.closeSchedulePlanner();
      if(typeof window.RaisingHub.closeSeasonReport === 'function') window.RaisingHub.closeSeasonReport();
      if(typeof window.RaisingHub.closeShopModal === 'function') window.RaisingHub.closeShopModal();
      if(typeof window.RaisingHub.closeMailboxModal === 'function') window.RaisingHub.closeMailboxModal();
      if(typeof window.RaisingHub.closeEndingScreen === 'function') window.RaisingHub.closeEndingScreen();
    } catch(e){}
  }
  if(typeof RelicsAndEvents !== 'undefined'){
    try {
      if(typeof RelicsAndEvents.closeRumorBoard === 'function') RelicsAndEvents.closeRumorBoard();
      if(typeof RelicsAndEvents.closeArenaLoadoutModal === 'function') RelicsAndEvents.closeArenaLoadoutModal();
    } catch(e){}
  }
  if(typeof window !== 'undefined' && window.AmbientFX && typeof window.AmbientFX.closeDeductionBoard === 'function'){
    try { window.AmbientFX.closeDeductionBoard(true); } catch(e){}
  }
  document.body.classList.remove('ai-drawer-open', 'roam', 'roam-dialog', 'cb-battle-active');
  $('portraits')?.classList.remove('roam-npc');
  show('pick-screen',0); show('game-screen',0); show('battle-screen',0); show('arena-overlay',0); show('panel',0); show('map-overlay',0); show('stats-overlay',0); show('sys-popup',0);
  show('codex',0); show('help-screen',0);
  if($('rumor-overlay')) show('rumor-overlay',0);
  if($('arena-loadout-modal')) show('arena-loadout-modal',0);
  if($('ice-deduction-modal')) show('ice-deduction-modal',0);
  if($('backlog-overlay')) show('backlog-overlay',0);
  uiShow();
  show('title-screen',1);
  commitStage(createStageState({ sceneInstance:'title:' + ++stageInstance }), true);
  setBG('bg-title');
  if(typeof VNUx !== 'undefined'){
    if(VNUx.setAutoMode) VNUx.setAutoMode(false);
    if(VNUx.setSkipMode) VNUx.setSkipMode(false);
    if(VNUx.closeBacklogModal) VNUx.closeBacklogModal();
    if(VNUx.closeSaveLoadModal) VNUx.closeSaveLoadModal();
    if(VNUx.closeChaptersModal) VNUx.closeChaptersModal();
    if(VNUx.closePrefsModal) VNUx.closePrefsModal();
    if(VNUx.closeCgLightbox) VNUx.closeCgLightbox();
  }
  if(typeof window !== 'undefined' && window.TitleDirector && typeof window.TitleDirector.returnToMain === 'function'){
    try { window.TitleDirector.returnToMain({ silent: true }); } catch(e){}
  }
  if(!opts.silent) sfx('modal_close');
  bgmPlayTitle({ fade: true });
  updateHUD();
  syncStageChromeMode();
  syncRaisingHubSafe();
  if(typeof startTitleSnowLoop === 'function') startTitleSnowLoop();
}
$('btn-title').onclick=()=>{ returnToTitle(); };
for(const id of ['btn-mute', 'btn-title-mute']){
  const btn = $(id);
  if(btn) btn.onclick = ()=>handleBgmButtonClick(btn);
}
document.addEventListener('click', e=>{
  const moreBtn = e.target && e.target.closest ? e.target.closest('#btn-hud-more') : null;
  if(moreBtn){
    e.stopPropagation();
    const hr = document.querySelector('#hud .hud-right');
    if(hr){
      syncHudChipLabels();
      const opened = !hr.classList.contains('more-open');
      if(!opened){
        closeHudMoreDrawer();
      } else {
        hr.classList.add('more-open', 'is-open');
        hr.setAttribute('data-hud-drawer', 'true');
        moreBtn.setAttribute('aria-expanded', 'true');
        moreBtn.setAttribute('aria-label', '收起菜单');
        const lbl = moreBtn.querySelector('.chip-lbl');
        if(lbl) lbl.textContent = '收起菜单';
      }
      sfx('click');
    }
    return;
  }
  const titleMuteBtn = e.target && e.target.closest ? e.target.closest('#btn-title-mute') : null;
  if(titleMuteBtn && !titleMuteBtn.onclick){
    handleBgmButtonClick(titleMuteBtn);
    return;
  }
  const hr = document.querySelector('#hud .hud-right');
  if(hr && (hr.classList.contains('more-open') || hr.classList.contains('is-open'))){
    if(!e.target || !e.target.closest || !e.target.closest('#hud .hud-right')){
      closeHudMoreDrawer();
    } else if(e.target.closest('.chip') && !e.target.closest('#btn-hud-more')){
      closeHudMoreDrawer();
    }
  }
});
$('btn-help').onclick=()=>{ closeHudMoreDrawer(); show('help-screen',1); sfx('modal_open'); };
$('btn-help-close').onclick=()=>{ show('help-screen',0); sfx('modal_close'); };
if($('btn-backlog')) $('btn-backlog').onclick=e=>{ if(e && e.stopPropagation) e.stopPropagation(); if(typeof VNUx!=='undefined'&&VNUx.toggleBacklogModal) VNUx.toggleBacklogModal(); else openBacklog(); };
if($('btn-backlog-close')) $('btn-backlog-close').onclick=()=>{ show('backlog-overlay',0); sfx('modal_close'); };
document.querySelectorAll('.modal-close-x[data-close-overlay]').forEach(btn=>{
  btn.onclick = ()=>{
    const id = btn.getAttribute('data-close-overlay');
    if(id){ show(id, 0); sfx('modal_close'); }
  };
});
$('btn-codex').onclick=()=>{
  closeHudMoreDrawer();
  if(typeof VNUx !== 'undefined' && VNUx.openCodexGallery){
    VNUx.openCodexGallery('cg');
    return;
  }
  show('codex',1); sfx('modal_open');
  const got = ACH.filter(a=>S.ach[a.id]);
  $('codex-list').innerHTML = `
    <p style="margin-bottom:8px">结局 ${codex.endings?.length||0} · 成就 ${got.length}/${ACH.length}</p>
    <p style="opacity:.7;font-size:12px">未解锁内容不会显示。</p>
    <div style="margin-top:12px">${got.map(a=>`<div class="p-ach">✦ ${a.name}</div>`).join('') || '（空）'}</div>`;
};
$('btn-codex-close').onclick=()=>{ show('codex',0); sfx('modal_close'); };

// 自由探索底部按钮直接推进季度，不再弹出二次选择或换季提示对话框
doNextTime = function(){
  if(isRaisingAnimationPending()) return;
  const growth = { growthFeedback: [] };
  do {
    advanceSeason(1, growth);
  } while(S.ageY < 1);
  showSeasonGrowth(growth);
  enterFreeRoam({deferGreeting:true});
  // 有剧情时，等剧情结束再显示本季度风物。
  S.seasonFlavorPending=true;
  save();
  if(checkStoryGates()) return;
  S.seasonFlavorPending=false;
  showSeasonFlavor(()=>{
    updateHUD();
    renderHotspots();
  });
  updateHUD();
  renderHotspots();
};


// unlock study with age via rest/advance
const _advDay = advanceDay;
advanceDay = function(n){
  _advDay(n);
  if(S.ageY>=1){ LOCS.study.unlock=true; LOCS.training.unlock=true; }
  if(S.ageY>=2){ LOCS.kitchen.unlock=true; LOCS.balcony.unlock=true; }
  if(S.ageY>=4){ LOCS.chapel.unlock=true; LOCS.town.unlock=true; }
  if(S.ageY>=6){ LOCS.cellar.unlock=true; }
  if(S.ageY>=8 && S.tier<2 && flag('mana_awakened')){ /* mid tier via lv */ }
  if(S.ageY>=3 && !flag('unlock_study_talk')){ flag('unlock_study_talk',1); }
};

function isOverlayVisible(id){
  const el = $(id);
  return !!(el && !el.classList.contains('hidden') && (!el.style || el.style.display !== 'none'));
}
function isBlockingOverlayForShortcut(){
  if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.isAnyBlockingOverlayOpen === 'function'){
    try { if(window.VNUx.isAnyBlockingOverlayOpen()) return true; } catch(e){}
  }
  const ids = [
    'cg-lightbox', 'vn-prefs-modal', 'vn-backlog-modal', 'vn-saveload-modal', 'vn-chapters-modal',
    'arena-loadout-modal', 'ice-deduction-modal', 'rumor-overlay',
    'letter-demo', 'sys-popup', 'panel', 'stats-overlay', 'map-overlay', 'help-screen', 'codex',
    'ending-screen', 'raising-action-overlay', 'schedule-overlay', 'season-report-overlay', 'shop-overlay', 'mailbox-overlay',
    'pick-screen', 'arena-overlay', 'duel-screen', 'battle-screen', 'ai-drawer', 'backlog-overlay', 'card'
  ];
  return ids.some(isOverlayVisible);
}
function isNonDialogModalBlockingSpace(){
  const nonSpaceCloseIds = [
    'cg-lightbox', 'vn-prefs-modal', 'vn-backlog-modal', 'vn-saveload-modal', 'vn-chapters-modal',
    'arena-loadout-modal', 'ice-deduction-modal', 'rumor-overlay',
    'help-screen', 'codex', 'ending-screen', 'raising-action-overlay', 'schedule-overlay', 'season-report-overlay',
    'shop-overlay', 'mailbox-overlay', 'letter-demo', 'pick-screen', 'arena-overlay',
    'battle-screen', 'duel-screen', 'ai-drawer'
  ];
  return nonSpaceCloseIds.some(isOverlayVisible);
}

// keyboard（优先接入 InputRouter：MODAL_ESCAPE=70 / VN_STAGE=50；无 InputRouter 时保留原全局监听兜底）
const GAME_RAISING_CLOSERS = {
  'raising-action-overlay': 'closeRaisingActionSheet',
  'schedule-overlay': 'closeSchedulePlanner',
  'season-report-overlay': 'closeSeasonReport',
  'shop-overlay': 'closeShopModal',
  'mailbox-overlay': 'closeMailboxModal',
  'ending-screen': 'closeEndingScreen',
};
function isKeyTargetEditable(tgt){
  if(typeof window !== 'undefined' && window.InputRouter && typeof window.InputRouter.isEditableTarget === 'function'){
    try { return !!window.InputRouter.isEditableTarget(tgt); } catch(e){}
  }
  const tagName = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : '';
  return !!(tgt && (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT' || tgt.isContentEditable));
}
function isWalletPanelOpen(){
  const panel = $('hud-wallet-panel');
  return !!(panel && !panel.hidden);
}
function isHudMoreDrawerOpen(){
  const hr = typeof document !== 'undefined' ? document.querySelector('#hud .hud-right') : null;
  return !!(hr && (hr.classList.contains('more-open') || hr.classList.contains('is-open') || hr.hasAttribute('data-hud-drawer')));
}
function isTitleSubModeOpen(){
  return !!(
    isOverlayVisible('title-screen')
    && typeof window !== 'undefined' && window.TitleDirector
    && typeof window.TitleDirector.getMode === 'function'
    && typeof window.TitleDirector.returnToMain === 'function'
    && window.TitleDirector.getMode() !== 'main'
  );
}
function hasGameModalEscapeTarget(){
  if(isOverlayVisible('letter-demo') || isOverlayVisible('sys-popup')) return true;
  for(const rid of Object.keys(GAME_RAISING_CLOSERS)){
    if(isOverlayVisible(rid)) return true;
  }
  if(
    isOverlayVisible('pick-screen') || isOverlayVisible('panel') || isOverlayVisible('stats-overlay')
    || isOverlayVisible('map-overlay') || isOverlayVisible('help-screen') || isOverlayVisible('codex')
    || isOverlayVisible('backlog-overlay')
  ){
    return true;
  }
  if(isOverlayVisible('ai-drawer') && typeof AIChatPanel !== 'undefined' && AIChatPanel.closeDrawer) return true;
  if(isWalletPanelOpen() || isHudMoreDrawerOpen() || isTitleSubModeOpen()) return true;
  if(typeof document !== 'undefined' && document.body && document.body.classList.contains('ui-hidden')) return true;
  return false;
}
function hasGameModalConfirmTarget(){
  if(isOverlayVisible('ai-drawer') || isNonDialogModalBlockingSpace()) return false;
  return (
    isOverlayVisible('sys-popup')
    || isOverlayVisible('panel')
    || isOverlayVisible('stats-overlay')
    || isOverlayVisible('map-overlay')
    || isOverlayVisible('backlog-overlay')
  );
}
function isGameModalKeyLayerActive(ev){
  if(!ev) return hasGameModalEscapeTarget() || isOverlayVisible('panel');
  if(ev.key === 'Escape' || ev.key === 'Esc') return hasGameModalEscapeTarget();
  if(ev.key === 'ArrowUp' || ev.key === 'ArrowDown' || ev.key === 'ArrowLeft' || ev.key === 'ArrowRight'){
    return isOverlayVisible('panel');
  }
  if(ev.key === ' ' || ev.key === 'Enter'){
    return hasGameModalConfirmTarget();
  }
  return false;
}
function handleGameModalKeyDown(e, ctx){
  const tgt = e.target;
  const isEditable = (ctx && typeof ctx.editable === 'boolean') ? ctx.editable : isKeyTargetEditable(tgt);
  if(e.key==='Escape' || e.key==='Esc'){
    // 严格按层级只关闭当前最顶层的单个弹窗（#letter-demo / #sys-popup / 养成弹窗 / #panel 等优先于 #ai-drawer）
    if(isOverlayVisible('letter-demo')){ closeLetterDemo(); return true; }
    if(isOverlayVisible('sys-popup')){ show('sys-popup',0); sfx('modal_close'); return true; }
    for(const rid of Object.keys(GAME_RAISING_CLOSERS)){
      if(isOverlayVisible(rid)){
        const rh = typeof window !== 'undefined' ? window.RaisingHub : null;
        const fn = rh && (rh[GAME_RAISING_CLOSERS[rid]] || rh.closeOverlay);
        if(typeof fn === 'function'){
          try { fn(rid); } catch(err){ show(rid,0); }
        }
        show(rid,0);
        sfx('modal_close');
        return true;
      }
    }
    if(isOverlayVisible('pick-screen')){ dismissPickScreen(); return true; }
    if(isOverlayVisible('panel')){ show('panel',0); sfx('modal_close'); return true; }
    if(isOverlayVisible('stats-overlay')){ show('stats-overlay',0); sfx('modal_close'); return true; }
    if(isOverlayVisible('map-overlay')){ show('map-overlay',0); sfx('modal_close'); return true; }
    if(isOverlayVisible('help-screen')){ show('help-screen',0); sfx('modal_close'); return true; }
    if(isOverlayVisible('codex')){ show('codex',0); sfx('modal_close'); return true; }
    if(isOverlayVisible('backlog-overlay')){ show('backlog-overlay',0); sfx('modal_close'); return true; }
    if(isOverlayVisible('ai-drawer') && typeof AIChatPanel !== 'undefined' && AIChatPanel.closeDrawer){
      AIChatPanel.closeDrawer({ wipePending: true });
      return true;
    }
    if(setWalletPanelOpen(false)){ const hg = $('hud-gold'); if(hg && typeof hg.focus === 'function') hg.focus(); return true; }
    if(closeHudMoreDrawer()) return true;
    if(isTitleSubModeOpen()){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      window.TitleDirector.returnToMain();
      return true;
    }
    if(typeof document !== 'undefined' && document.body && document.body.classList.contains('ui-hidden')){ uiShow(); return true; }
    return false;
  }
  if(isEditable || tgt?.closest?.('#hud-gold, #hud-wallet-panel')) return false;
  if(isOverlayVisible('ai-drawer')) return false;
  if((e.key==='ArrowUp' || e.key==='ArrowDown' || e.key==='ArrowLeft' || e.key==='ArrowRight') && isOverlayVisible('panel')){
    const invShell = $('panel-body') && $('panel-body').querySelector('.inv-gb-shell');
    if(invShell && typeof invShell._moveInvFocus === 'function'){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      invShell._moveInvFocus(e.key);
      return true;
    }
  }
  if(e.key===' ' || e.key==='Enter'){
    if(isNonDialogModalBlockingSpace()) return false;
    // 系统弹窗优先级最高（可能叠在 CG/报幕卡之上）：空格/回车关闭
    if(isOverlayVisible('sys-popup')){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      show('sys-popup',0); sfx('modal_close'); return true;
    }
    // 各面板：空格/回车关闭（preventDefault 防止聚焦的 HUD/标签按钮在 keyup 再次打开面板）
    if(isOverlayVisible('panel')){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      show('panel',0); sfx('modal_close'); return true;
    }
    if(isOverlayVisible('stats-overlay')){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      show('stats-overlay',0); sfx('modal_close'); return true;
    }
    if(isOverlayVisible('map-overlay')){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      show('map-overlay',0); sfx('modal_close'); return true;
    }
    if(isOverlayVisible('backlog-overlay')){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      show('backlog-overlay',0); sfx('modal_close'); return true;
    }
  }
  return false;
}
function isGameVnStageKeyLayerActive(){
  if(isOverlayVisible('ai-drawer') || isOverlayVisible('battle-screen') || isOverlayVisible('duel-screen') || isOverlayVisible('arena-overlay')){
    return false;
  }
  if(stagePause || (cgActive && isOverlayVisible('cg-screen')) || isOverlayVisible('card')) return true;
  return isOverlayVisible('game-screen') && !isOverlayVisible('title-screen');
}
function handleGameVnStageKeyDown(e, ctx){
  const tgt = e.target;
  const isEditable = (ctx && typeof ctx.editable === 'boolean') ? ctx.editable : isKeyTargetEditable(tgt);
  if(isEditable || tgt?.closest?.('#hud-gold, #hud-wallet-panel')) return false;
  if(isOverlayVisible('ai-drawer')) return false;
  if(e.key===' ' || e.key==='Enter'){
    // 若非空格关闭型弹窗（帮助/图鉴/养成/信笺/VN弹窗/战斗等）正在展示，禁止穿透推进对话
    if(isNonDialogModalBlockingSpace()) return false;
    if(stagePause){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      if(!e.repeat) stagePause.card.onclick?.();
      return true;
    }
    // CG 演出：空格/回车也能推进下一句
    if(cgActive && isOverlayVisible('cg-screen')){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      if(typeof $('cg-screen').onclick === 'function'){ $('cg-screen').onclick(); }
      return true;
    }
    // 章节报幕 card：空格/回车翻页
    const cd=$('card');
    if(cd && !cd.classList.contains('hidden')){
      if(typeof e.preventDefault === 'function') e.preventDefault();
      if(typeof cd.onclick === 'function'){ cd.onclick(); }
      return true;
    }
    if(typeof window !== 'undefined' && window.VNUx && typeof window.VNUx.isAnyBlockingOverlayOpen === 'function' && window.VNUx.isAnyBlockingOverlayOpen()) return false;
    if(isOverlayVisible('game-screen') && !isOverlayVisible('title-screen')){
      const focusedBtn = tgt && tgt.closest ? tgt.closest('button') : null;
      if(focusedBtn && (focusedBtn.closest('#choices') || focusedBtn.closest('#action-bar') || focusedBtn.closest('#hotspots'))) return false;
      if(typeof e.preventDefault === 'function') e.preventDefault();
      $('text-box').click();
      return true;
    }
    return false;
  }
  if((e.key==='p'||e.key==='P') && !e.ctrlKey && !e.metaKey && !e.altKey && isOverlayVisible('game-screen') && !cgActive && !isBlockingOverlayForShortcut() && isSystemAwakened()){
    openPanel('status');
    return true;
  }
  if((e.key==='l'||e.key==='L') && !e.ctrlKey && !e.metaKey && !e.altKey && isOverlayVisible('game-screen')){
    if(typeof VNUx!=='undefined'&&VNUx.toggleBacklogModal) return false; // 由 js/vn-ux.js 统一接管 L 键，避免双弹窗重叠
    const bo = $('backlog-overlay');
    if(bo && bo.classList.contains('hidden')){ openBacklog(); return true; }
    else if(bo){ show('backlog-overlay', 0); return true; }
  }
  if((e.key==='h'||e.key==='H') && !e.ctrlKey && !e.metaKey && !e.altKey && isOverlayVisible('game-screen') && !isOverlayVisible('title-screen') && !cgActive && !isBlockingOverlayForShortcut()){
    if(typeof e.preventDefault === 'function') e.preventDefault();
    sfx('ui_tick', { gain: 0.65 });
    uiToggle();
    return true;
  }
  if((e.key==='m'||e.key==='M') && !e.ctrlKey && !e.metaKey && !e.altKey && S.freeRoam && isOverlayVisible('game-screen') && !cgActive && !isBlockingOverlayForShortcut()){
    if((Number(S.ageY) || 0) < 1){
      toast('你还太小，还不能独自查看舆图。');
      sfx('bad');
      return true;
    }
    openMap();
    return true;
  }
  return false;
}
if(typeof window !== 'undefined' && window.InputRouter && typeof window.InputRouter.register === 'function'){
  const irPrio = window.InputRouter.PRIORITY || {};
  window.InputRouter.register('game-modal-escape', {
    priority: typeof irPrio.MODAL_ESCAPE === 'number' ? irPrio.MODAL_ESCAPE : 70,
    allowEditable: false,
    allowEscapeInEditable: true,
    isActive: isGameModalKeyLayerActive,
    handler: handleGameModalKeyDown
  });
  window.InputRouter.register('game-vn-stage', {
    priority: typeof irPrio.VN_STAGE === 'number' ? irPrio.VN_STAGE : 50,
    allowEditable: false,
    allowEscapeInEditable: false,
    isActive: isGameVnStageKeyLayerActive,
    handler: handleGameVnStageKeyDown
  });
} else if(typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  document.addEventListener('keydown', e=>{
    if(handleGameModalKeyDown(e, null)) return;
    handleGameVnStageKeyDown(e, null);
  });
}


function getAvailableOptionalEvents(locId){
  const list = (typeof window !== 'undefined' && Array.isArray(window.OPTIONAL_STORY_EVENTS)) ? window.OPTIONAL_STORY_EVENTS : [];
  if(!list.length || !locId) return [];
  const normPhase = (S.phase === 'prologue' || S.phase === 'childhood' || S.phase === 'youth')
    ? 'child'
    : (S.phase === 'finale' ? 'journey' : S.phase);
  const viewS = Object.assign({}, S, { phase: normPhase });
  const out = [];
  for(const ev of list){
    if(!ev || !ev.id || !SCENES[ev.id]) continue;
    if(Array.isArray(ev.locs) && !ev.locs.includes(locId)) continue;
    if(ev.flagDone && flag(ev.flagDone)) continue;
    let ok = true;
    if(typeof ev.when === 'function'){
      try { ok = !!ev.when(viewS, flag); } catch(e) { ok = false; }
    }
    if(ok) out.push(ev);
  }
  return out;
}

// ===== merge full story from story.js, story-vol3.js, story-vol4.js & events-vol*.js =====
(function mergeStory(){
  const pack = (typeof STORY_SCENES !== 'undefined') ? STORY_SCENES : (typeof window!=='undefined' ? window.STORY_SCENES : null);
  const pack3 = (typeof STORY_VOL3_SCENES !== 'undefined') ? STORY_VOL3_SCENES : (typeof window!=='undefined' ? window.STORY_VOL3_SCENES : null);
  const pack4 = (typeof STORY_VOL4_SCENES !== 'undefined') ? STORY_VOL4_SCENES : (typeof window!=='undefined' ? window.STORY_VOL4_SCENES : null);
  const packOpt = (typeof OPTIONAL_EVENT_SCENES !== 'undefined') ? OPTIONAL_EVENT_SCENES : (typeof window!=='undefined' ? window.OPTIONAL_EVENT_SCENES : null);
  if(!pack && !pack3 && !pack4 && !packOpt){ console.warn('[story] STORY_SCENES missing'); return; }
  if(pack) Object.keys(pack).forEach(k=>{ SCENES[k] = pack[k]; });
  if(pack3) Object.keys(pack3).forEach(k=>{ SCENES[k] = pack3[k]; });
  if(pack4) Object.keys(pack4).forEach(k=>{ SCENES[k] = pack4[k]; });
  if(packOpt) Object.keys(packOpt).forEach(k=>{ SCENES[k] = packOpt[k]; });
  // 注册 4 场从强制队列转为主动触发的整场原著事件
  if(typeof window !== 'undefined'){
    window.OPTIONAL_STORY_EVENTS = window.OPTIONAL_STORY_EVENTS || [];
    const promoted = [
      {
        id: 's_alice_wind_teach', vol: '第一卷 主动事件', title: '花园教爱丽丝风魔法',
        label: '事件·教爱丽丝风魔法', icon: 'spark', locs: ['garden'],
        flagDone: 'ch_alice_wind', novelRef: '一·4 L4445–4535', sourceChars: 796,
        when: (st, fl) => st.phase === 'child' && (fl('ch_alice_affinity') || st.ageY >= 8) && !fl('ch_alice_wind')
      },
      {
        id: 's_micro', vol: '第一卷 主动事件', title: '微服出行·利维莫尔镇',
        label: '事件·微服逛集市', icon: 'market', locs: ['parlor', 'hallway', 'town'],
        flagDone: 'ch_micro', novelRef: '一·4.1 L4915–5363', sourceChars: 3037,
        when: (st, fl) => st.phase === 'child' && st.ageY >= 8 && !fl('ch_micro')
      },
      {
        id: 's_beatrice_day', vol: '第一卷 主动事件', title: '贝阿特丽丝大人的一天',
        label: '事件·贝蒂的一整天', icon: 'sword', locs: ['training', 'hallway'],
        flagDone: 'ch_beatrice_day', novelRef: '一·4.2 L5369–5955', sourceChars: 2945,
        when: (st, fl) => st.phase === 'child' && st.ageY >= 7 && !fl('ch_beatrice_day')
      },
      {
        id: 's_glow_sheep', vol: '第三卷 主动事件', title: '番外·夜里的萤尾羊',
        label: '事件·夜游萤尾羊', icon: 'spark', locs: ['jikan'],
        flagDone: 'ch_glow_sheep', novelRef: '三·3.1 L18248–18592', sourceChars: 3985,
        when: (st, fl) => st.phase === 'journey' && fl('ch_north_forest') && !fl('ch_glow_sheep')
      }
    ];
    promoted.forEach(ev => {
      if(!window.OPTIONAL_STORY_EVENTS.some(x => x && x.id === ev.id)){
        window.OPTIONAL_STORY_EVENTS.push(ev);
      }
    });
  }
  const chaps = (typeof STORY_CHAPTERS !== 'undefined') ? STORY_CHAPTERS : (typeof window!=='undefined' ? window.STORY_CHAPTERS : null);
  const chaps3 = (typeof STORY_VOL3_CHAPTERS !== 'undefined') ? STORY_VOL3_CHAPTERS : (typeof window!=='undefined' ? window.STORY_VOL3_CHAPTERS : null);
  const chaps4 = (typeof STORY_VOL4_CHAPTERS !== 'undefined') ? STORY_VOL4_CHAPTERS : (typeof window!=='undefined' ? window.STORY_VOL4_CHAPTERS : null);
  const spliceBeforeEnding = (list)=>{
    if(!Array.isArray(chaps) || !Array.isArray(list)) return;
    const toAdd = list.filter(c => c && !chaps.some(x => x && x.id === c.id));
    const endingIdx = chaps.findIndex(c => c && c.id === 's_ending_menu');
    if(endingIdx >= 0) chaps.splice(endingIdx, 0, ...toAdd);
    else chaps.push(...toAdd);
  };
  spliceBeforeEnding(chaps3);
  spliceBeforeEnding(chaps4);
  console.log('[story] merged scenes', Object.keys(SCENES).length, 'optional events', (typeof window!=='undefined' && window.OPTIONAL_STORY_EVENTS) ? window.OPTIONAL_STORY_EVENTS.length : 0);
})();

let _snowRaf = 0;
let _snowVisBound = false;
function startTitleSnowLoop(){
  if(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')) return;
  const canvas = $('title-snow-canvas');
  const titleScr = $('title-screen');
  if(!canvas || !titleScr || titleScr.classList.contains('hidden')) return;
  let ctx = null;
  try { ctx = canvas.getContext('2d'); } catch(e){}
  if(!ctx) return;
  if(_snowRaf) return;
  const reduceMotion = !!(typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if(!reduceMotion && typeof requestAnimationFrame !== 'function') return;

  let cw = 1440, ch = 900, dpr = 1;
  const syncSize = ()=>{
    cw = titleScr.clientWidth || window.innerWidth || 1440;
    ch = titleScr.clientHeight || window.innerHeight || 900;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const pw = Math.max(1, Math.round(cw * dpr));
    const ph = Math.max(1, Math.round(ch * dpr));
    if(canvas.width !== pw || canvas.height !== ph){
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  syncSize();

  // NeonCat V3 palette: deep ink #1B2333, sapphire #1C4CB8, ice cyan #6BC5F8, whisper gold #C9B48A
  const PALETTE = [
    { name: 'ink',      rgb: '27, 35, 51',    weight: 0.36 },
    { name: 'sapphire', rgb: '28, 76, 184',   weight: 0.28 },
    { name: 'cyan',     rgb: '107, 197, 248', weight: 0.24 },
    { name: 'gold',     rgb: '201, 180, 138', weight: 0.12 },
  ];
  const pickTint = (idx)=>{
    const roll = ((idx * 0.61803398875) % 1 + Math.random() * 0.22) % 1;
    let acc = 0;
    for(const item of PALETTE){
      acc += item.weight;
      if(roll <= acc) return item;
    }
    return PALETTE[0];
  };

  // 3-depth floating sharp diamond crystal specks (diameter 2px–5px, zero blurry circles)
  const motes = [];
  const total = cw <= 720 ? 36 : 52;
  for(let idx = 0; idx < total; idx++){
    const depth = idx < Math.round(total * 0.44) ? 0 : (idx < Math.round(total * 0.82) ? 1 : 2);
    const tint = pickTint(idx);
    const halfSize = depth === 0
      ? (1.0 + Math.random() * 0.55)      // 2.0–3.1px sharp far dust
      : (depth === 1
        ? (1.55 + Math.random() * 0.65)   // 3.1–4.4px mid crystal shards
        : (2.05 + Math.random() * 0.55)); // 4.1–5.2px near accent diamonds
    const aspect = 0.62 + Math.random() * 0.28;
    const baseAlpha = depth === 0
      ? (0.18 + Math.random() * 0.18)
      : (depth === 1
        ? (0.34 + Math.random() * 0.26)
        : (0.48 + Math.random() * 0.30));
    const speedScale = depth === 0 ? 0.55 : (depth === 1 ? 0.88 : 1.22);
    const dirX = (Math.random() < 0.65 ? 1 : -1) * (0.05 + Math.random() * 0.11) * speedScale;
    const dirY = -(0.06 + Math.random() * 0.14) * speedScale;
    motes.push({
      depth,
      tint,
      x: Math.random() * cw,
      y: Math.random() * ch,
      ry: halfSize,
      rx: halfSize * aspect,
      vx: dirX,
      vy: dirY,
      alpha: tint.name === 'gold' ? baseAlpha * 0.92 : baseAlpha,
      rot: (Math.random() - 0.5) * Math.PI,
      vrot: (Math.random() < 0.5 ? -1 : 1) * (0.002 + Math.random() * 0.0055),
      phase: Math.random() * Math.PI * 2,
      vphase: 0.011 + Math.random() * 0.014,
      swayAmp: 0.04 + Math.random() * 0.07,
      parallax: depth === 0 ? -5 : (depth === 1 ? -12 : -21),
    });
  }

  const drawFrame = (dt)=>{
    syncSize();
    ctx.clearRect(0, 0, cw, ch);
    if(typeof window !== 'undefined' && window.AmbientFX && typeof window.AmbientFX.isEnabled === 'function' && !window.AmbientFX.isEnabled()){
      return;
    }
    const par = (typeof window !== 'undefined' && window.TitleDirector && typeof window.TitleDirector.getParallax === 'function')
      ? window.TitleDirector.getParallax()
      : { x: 0, y: 0 };
    const pxOff = Number.isFinite(par.x) ? par.x : 0;
    const pyOff = Number.isFinite(par.y) ? par.y : 0;
    const pad = 18;

    for(const f of motes){
      if(dt > 0){
        f.phase += f.vphase * dt;
        f.rot += f.vrot * dt;
        f.x += (f.vx + Math.sin(f.phase * 0.72 + f.y * 0.006) * f.swayAmp) * dt;
        f.y += (f.vy + Math.cos(f.phase * 0.54 + f.x * 0.005) * (f.swayAmp * 0.45)) * dt;
        if(f.y < -pad){
          f.y = ch + pad * 0.6;
          f.x = Math.random() * cw;
        } else if(f.y > ch + pad){
          f.y = -pad * 0.6;
          f.x = Math.random() * cw;
        }
        if(f.x < -pad) f.x = cw + pad * 0.6;
        else if(f.x > cw + pad) f.x = -pad * 0.6;
      }

      const twinkle = 0.72 + 0.28 * Math.sin(f.phase);
      const opacity = Math.min(0.92, f.alpha * twinkle);
      const dx = f.x + pxOff * f.parallax;
      const dy = f.y + pyOff * (f.parallax * 0.72);
      const rx = f.rx;
      const ry = f.ry;

      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(f.rot);

      ctx.beginPath();
      ctx.moveTo(0, -ry);
      ctx.lineTo(rx, 0);
      ctx.lineTo(0, ry);
      ctx.lineTo(-rx, 0);
      ctx.closePath();
      ctx.fillStyle = `rgba(${f.tint.rgb}, ${opacity.toFixed(3)})`;
      ctx.fill();
      if(f.depth === 2){
        ctx.strokeStyle = `rgba(${f.tint.rgb}, ${(opacity * 0.55).toFixed(3)})`;
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }

      // Subtle crystalline upper-right facet glint on mid & near sapphire/cyan specks
      if(f.depth >= 1 && (f.tint.name === 'sapphire' || f.tint.name === 'cyan')){
        ctx.beginPath();
        ctx.moveTo(0, -ry);
        ctx.lineTo(rx, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = `rgba(255, 255, 255, ${(opacity * 0.42).toFixed(3)})`;
        ctx.fill();
      }
      ctx.restore();
    }
  };

  if(reduceMotion){
    drawFrame(0);
    return;
  }

  let lastTs = 0;
  const step = (ts)=>{
    if(!titleScr || titleScr.classList.contains('hidden') || document.hidden){
      _snowRaf = 0;
      lastTs = 0;
      return;
    }
    if(typeof window !== 'undefined' && window.AmbientFX && typeof window.AmbientFX.isEnabled === 'function' && !window.AmbientFX.isEnabled()){
      syncSize();
      ctx.clearRect(0, 0, cw, ch);
      _snowRaf = 0;
      lastTs = 0;
      return;
    }
    const bsEl = $('battle-screen');
    const aoEl = $('arena-overlay');
    if((bsEl && !bsEl.classList.contains('hidden')) || (aoEl && !aoEl.classList.contains('hidden'))){
      lastTs = 0;
      _snowRaf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(step) : 0;
      return;
    }
    const dt = lastTs ? Math.min(3, Math.max(0.25, (ts - lastTs) / 16.667)) : 1;
    lastTs = ts;
    drawFrame(dt);
    _snowRaf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(step) : 0;
  };
  if(!_snowVisBound && typeof document !== 'undefined'){
    _snowVisBound = true;
    document.addEventListener('visibilitychange', ()=>{
      if(!document.hidden){
        const tsEl = $('title-screen');
        if(tsEl && !tsEl.classList.contains('hidden')) startTitleSnowLoop();
      } else if(_snowRaf && typeof cancelAnimationFrame === 'function'){
        cancelAnimationFrame(_snowRaf);
        _snowRaf = 0;
      }
    });
    if(typeof MutationObserver === 'function'){
      const bindFxObs = ()=>{
        const afxCanvas = $('ambient-fx-canvas');
        if(!afxCanvas || afxCanvas.__titleSnowObserved) return;
        afxCanvas.__titleSnowObserved = true;
        const obs = new MutationObserver(()=>{
          const tsEl = $('title-screen');
          if(!document.hidden && tsEl && !tsEl.classList.contains('hidden')
            && window.AmbientFX && typeof window.AmbientFX.isEnabled === 'function' && window.AmbientFX.isEnabled()){
            startTitleSnowLoop();
          }
        });
        obs.observe(afxCanvas, { attributes: true, attributeFilter: ['class'] });
      };
      bindFxObs();
      setTimeout(bindFxObs, 400);
    }
  }
  _snowRaf = requestAnimationFrame(step);
}

// boot
updateContinueBtn();
updateHUD();
notifyBgmStateChange();
syncUiToggleBtn(false);
syncHudChipLabels();
if(typeof document !== 'undefined'){
  const onDomBoot = ()=>{
    syncHudChipLabels();
    bgmAttachOverlayHooks();
    if(!isJsdomEnv() && bgmIsTitleScreenVisible() && !bgmKey && !bgmUserPausedTitle){
      bgmPlayTitle({ fade: false });
    }
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onDomBoot, { once: true });
  setTimeout(onDomBoot, 0);
}
startTitleSnowLoop();
bgmBindGlobalUnlock(); // 全局用户手势解锁音频
applySettings(); // 应用已保存的设置（bgm音量/背景亮度）
if(!isJsdomEnv() && bgmIsTitleScreenVisible()){
  bgmPlayTitle({ fade: false });
}
console.log('[转生千金] ready · scenes', Object.keys(SCENES).length);
if(typeof window !== 'undefined'){
  window.SCENES = SCENES;
  window.S = S;
  window.show = show;
  window.uiIco = uiIco;
  window.whoIsHere = whoIsHere;
  window.checkStoryGates = checkStoryGates;
  window.phaseAreaAllowed = phaseAreaAllowed;
  window.getStoryChain = ()=>storyChain;
  window.love = typeof love !== 'undefined' ? love : ()=>{};
  window.flag = typeof flag !== 'undefined' ? flag : ()=>{};
  window.know = typeof know !== 'undefined' ? know : ()=>{};
  window.sysPopup = typeof sysPopup !== 'undefined' ? sysPopup : ()=>{};
  window.toast = typeof toast !== 'undefined' ? toast : ()=>{};
  window.sfx = typeof sfx !== 'undefined' ? sfx : ()=>{};
  window.sfxSetVolume = sfxSetVolume;
  window.sfxGetVolume = ()=>sfxVolume;
  window.setMuted = setMuted;
  window.isMuted = isMuted;
  window.bgmSetMuted = bgmSetMuted;
  window.bgmToggleMute = bgmToggleMute;
  window.closeHudMoreDrawer = closeHudMoreDrawer;
  window.openLetterDemo = openLetterDemo;
  window.closeLetterDemo = closeLetterDemo;
  window.setTypeSpeed = setTypeSpeed;
  window.getTypeSpeed = getTypeSpeed;
  window.advanceDialog = advanceDialog;
  window.returnToTitle = returnToTitle;
  window.TITLE_BGM_KEY = TITLE_BGM_KEY;
  window.TITLE_BGM_TITLE = TITLE_BGM_TITLE;
  window.bgmKeyForBg = typeof bgmTypeForBg !== 'undefined' ? bgmTypeForBg : ()=>{};
  window.bgmTypeForBg = typeof bgmTypeForBg !== 'undefined' ? bgmTypeForBg : ()=>{};
  window.bgmPlay = typeof bgmPlay !== 'undefined' ? bgmPlay : ()=>{};
  window.bgmPlayTitle = typeof bgmPlayTitle !== 'undefined' ? bgmPlayTitle : ()=>{};
  window.bgmStop = typeof bgmStop !== 'undefined' ? bgmStop : ()=>{};
  window.bgmSetVolume = typeof bgmSetVolume !== 'undefined' ? bgmSetVolume : ()=>{};
  window.bgmGetVolume = ()=>bgmVolume;
  window.bgmSetDuck = typeof bgmSetDuck !== 'undefined' ? bgmSetDuck : ()=>1;
  window.bgmGetDuck = ()=>bgmDuckGain;
  window.bgmUnlock = typeof bgmUnlock !== 'undefined' ? bgmUnlock : ()=>{};
  window.bgmPlayType = typeof bgmPlayType !== 'undefined' ? bgmPlayType : ()=>{};
  window.bgmRestoreScene = typeof bgmRestoreScene !== 'undefined' ? bgmRestoreScene : ()=>{};
  window.bgmSceneResume = typeof bgmSceneResume !== 'undefined' ? bgmSceneResume : ()=>{};
  window.bgmRestoreContext = typeof bgmRestoreContext !== 'undefined' ? bgmRestoreContext : ()=>{};
  window.bgmEnterOverlay = typeof bgmEnterOverlay !== 'undefined' ? bgmEnterOverlay : ()=>{};
  window.bgmLeaveOverlay = typeof bgmLeaveOverlay !== 'undefined' ? bgmLeaveOverlay : ()=>{};
  window.bgmEnterArenaHub = typeof bgmEnterArenaHub !== 'undefined' ? bgmEnterArenaHub : ()=>{};
  window.bgmLeaveArenaHub = typeof bgmLeaveArenaHub !== 'undefined' ? bgmLeaveArenaHub : ()=>{};
  window.bgmShiftBattlePhase2 = typeof bgmShiftBattlePhase2 !== 'undefined' ? bgmShiftBattlePhase2 : ()=>{};
  window.bgmResolveTypeForKey = typeof bgmResolveTypeForKey !== 'undefined' ? bgmResolveTypeForKey : ()=>null;
  window.bgmEndBattle = typeof bgmEndBattle !== 'undefined' ? bgmEndBattle : ()=>{};
  window.bgmIsActuallyPlaying = typeof bgmIsActuallyPlaying !== 'undefined' ? bgmIsActuallyPlaying : ()=>false;
  window.bgmGetState = typeof bgmGetState !== 'undefined' ? bgmGetState : ()=>({});
  window.bgmSetTitleUserPaused = function(v){ bgmUserPausedTitle = !!v; notifyBgmStateChange(); };
  window.encodeAudioPath = typeof encodeAudioPath !== 'undefined' ? encodeAudioPath : (f => String(f || ''));
  window.BGM_FILES = typeof BGM_FILES !== 'undefined' ? BGM_FILES : {};
  window.BGM_GROUPS = typeof BGM_GROUPS !== 'undefined' ? BGM_GROUPS : {};
  window.BGM_TRACK_GAIN = typeof BGM_TRACK_GAIN !== 'undefined' ? BGM_TRACK_GAIN : {};
  window.ACH = ACH;
  window.codex = codex;
  window.saveCodex = saveCodex;
  window.FAILED_PORTRAIT_URLS = FAILED_PORTRAIT_URLS;
  window.resolvePortrait = resolvePortrait;
  window.resolvePortraitFallback = resolvePortraitFallback;
  window.LOCS = LOCS;
  window.__LOCS = LOCS;
  window.CHARS = CHARS;
  window.save = save;
  window.load = load;
  window.runScene = runScene;
  window.enterFreeRoam = enterFreeRoam;
  window.openPanel = openPanel;
  window.openStatsPanel = openStatsPanel;
  window.openStatsOverlay = openStatsOverlay;
  window.triggerBraveGift = triggerBraveGift;
  window.dismissPickScreen = dismissPickScreen;
  window.updateHUD = updateHUD;
  window.syncStageChromeMode = syncStageChromeMode;
  window.updateContinueBtn = updateContinueBtn;
  window.updateLocBar = updateLocBar;
  window.baseState = baseState;
  window.migrateStorySave = migrateStorySave;
  window.runSceneQueue = runSceneQueue;
  window.resumePendingStories = resumePendingStories;
  window.AGE_FLOOR_V3 = AGE_FLOOR_V3;
  window.TRAIN_ACTIONS = TRAIN_ACTIONS;
  window.applyTrainAction = applyTrainAction;
  window.runTrainAction = runTrainAction;
  window.takeCourse = takeCourse;
  window.triggerSickPlot = triggerSickPlot;
  window.openMap = openMap;
  window.spendST = spendST;
  window.trainActionsHere = trainActionsHere;
  window.availableCourses = availableCourses;
  window.trainActionSpec = trainActionSpec;
  window.courseAction = courseAction;
  window.courseTier = courseTier;
  window.courseStageName = courseStageName;
  window.trainTierLabel = trainTierLabel;
  window.trainTierSt = trainTierSt;
  window.statInt = statInt;
  window.fmtGain = fmtGain;
  window.adjustLeisureSafe = adjustLeisureSafe;
  window.MAIN_STAFF_DEFS = MAIN_STAFF_DEFS;
  window.syncStatsToAge = syncStatsToAge;
  window.getCombatRingAssistMode = getCombatRingAssistMode;
  window.setCombatRingAssistMode = setCombatRingAssistMode;
  window.getCombatCasualMode = getCombatCasualMode;
  window.setCombatCasualMode = setCombatCasualMode;
  window.getCombatAutoEndTurn = getCombatAutoEndTurn;
  window.setCombatAutoEndTurn = setCombatAutoEndTurn;
  window.syncSettingsPanelCombatDOM = syncSettingsPanelCombatDOM;
  window.setBG = setBG;
  window.setPov = setPov;
  window.cgHide = cgHide;
  window.clearPortraits = clearPortraits;
  window.applyStage = applyStage;
  document.addEventListener('DOMContentLoaded', installStageAIBridge, { once:true });
  Object.assign(window, { SCENE_CUT, ENTER, EXIT, TALK, THINK, NARR });
  window.StageDirector = Object.freeze({
    getState:()=>JSON.parse(JSON.stringify(stageState)),
    setExpression:setStageExpression
  });
  window.syncLocUnlocksForState = syncLocUnlocksForState;
  window.renderHotspots = renderHotspots;
  window.layoutRoamSkyBandHotspots = layoutRoamSkyBandHotspots;
  window.STORY_CHAPTERS = typeof STORY_CHAPTERS !== 'undefined' ? STORY_CHAPTERS : window.STORY_CHAPTERS;
  window.__STORY_CHAPTERS = window.STORY_CHAPTERS;
  window.STORY_GATE_BY_SCENE = STORY_GATE_BY_SCENE;
  window.__vnApplyLoadedState = function(restored, curSc, curChain){
    cancelStagePause();
    stageLoadPending = true;
    setWalletPanelOpen(false);
    S = restored;
    window.S = S;
    currentScene = curSc || null;
    storyChain = curChain || null;
    roamDialogActive = false;
    if(typeof document !== 'undefined' && document.body){
      document.body.classList.remove('roam', 'roam-dialog');
    }
    bgmLoc = null;
    bgmOverlayStack = [];
    sceneBgmType = null;
    syncLocUnlocksForState();
    const preHideRoamDialog = shouldPreHideDialogOnRoamLoad(curSc, curChain);
    if(preHideRoamDialog){
      if(typeof document !== 'undefined' && document.body) document.body.classList.add('roam');
      setDialogHidden(true);
    } else {
      setDialogHidden(false);
    }
    syncStageChromeMode();
    syncRaisingHubSafe();
  };
}
