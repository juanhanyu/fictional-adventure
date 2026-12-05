/**
 * 《转生千金～到了异世界就要悠闲地生活》
 * 门控型 F9 工程调试台 (js/dev-console.js)
 *
 * 严格门禁：
 *   仅当 window.IndieDesktop?.isDevMode?.() / window.DesktopShell?.isDevMode?.()
 *   或 URL 含 ?dev=1 / ?debug=1 时才初始化、挂载 F9 快捷键并导出 window.DevConsole。
 *   正式版加载后零 DOM 创建、零事件挂载、零全局污染。
 *
 * 视觉与安全约束：
 *   - 雪瓷冰白 (#FAFBFD) × 皇家蓝 (#1658EB) 冰晶切角风格，严禁暗黑控制台与圆框套圆框
 *   - 严禁原生 title 属性（统一使用 data-indie-tip）
 *   - 严禁内联 on*= 事件属性，全量使用 addEventListener（严格满足 CSP script-src 'self'）
 */
(function (root) {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  /* ==================== 1. 严格开发态门禁 ==================== */

  function isDevGateEnabled() {
    try {
      if (root.IndieDesktop && typeof root.IndieDesktop.isDevMode === 'function' && root.IndieDesktop.isDevMode()) {
        return true;
      }
      if (root.DesktopShell && typeof root.DesktopShell.isDevMode === 'function' && root.DesktopShell.isDevMode()) {
        return true;
      }
      var search = (root.location && root.location.search) || '';
      if (search) {
        if (typeof URLSearchParams !== 'undefined') {
          var params = new URLSearchParams(search);
          if (params.get('dev') === '1' || params.get('debug') === '1') {
            return true;
          }
        } else if (/(?:^|[?&])(?:dev|debug)=1(?:&|$)/.test(search)) {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  // 正式版直接静默退出：零 DOM、零监听、零全局变量
  if (!isDevGateEnabled()) {
    return;
  }

  /* ==================== 2. 常量与内部状态 ==================== */

  var MANAGED_PREFIXES = ['ojousama_', 'vn_', 'ves_', 'combat_', 'codex_'];
  var SEASONS_LABEL = ['春', '夏', '秋', '冬'];
  var TOD_LABEL = ['清晨', '上午', '下午', '傍晚', '夜晚'];
  var TIER_LABEL = ['无', '初级', '中级', '高级', '圣级', '王级', '帝级', '神级'];
  var PHASE_LABEL = {
    prologue: '序章',
    childhood: '童年',
    child: '童年',
    youth: '少时',
    academy: '学院篇',
    journey: '旅途篇',
    finale: '终章'
  };
  var FALLBACK_AXES = [
    { charId: 'alice', name: '爱丽丝', leftKey: 'independence', leftLabel: '独立思考', rightKey: 'obsession', rightLabel: '执念依恋' },
    { charId: 'noelle', name: '诺艾儿', leftKey: 'partnership', leftLabel: '平等同盟', rightKey: 'guarded_pride', rightLabel: '自尊防线' },
    { charId: 'charlotte', name: '夏洛特', leftKey: 'candor', leftLabel: '卸下面具', rightKey: 'rivalry', rightLabel: '骄傲较劲' },
    { charId: 'aino', name: '艾诺', leftKey: 'kinship', leftLabel: '极北知己', rightKey: 'austere_mentor', rightLabel: '严苛试炼' },
    { charId: 'jilan', name: '霁岚', leftKey: 'hearth', leftLabel: '归处暖灯', rightKey: 'wanderlust', rightLabel: '并肩远行' }
  ];
  var AUTO_REFRESH_MS = 500;
  var ROUTER_LAYER_ID = 'dev-console';

  var consoleState = {
    open: false,
    activeTab: 'state',
    autoRefresh: true,
    refreshTimer: null,
    overlayEl: null,
    refs: null,
    routerCleanup: null,
    lastHandledKeyEvent: null,
    lastChapterSig: '',
    lastStageSig: '',
    statusText: '只读诊断已就绪'
  };

  /* ==================== 3. 通用安全工具 ==================== */

  function safeCall(fn, ctx, args) {
    if (typeof fn !== 'function') return undefined;
    try {
      return fn.apply(ctx || null, args || []);
    } catch (e) {
      return undefined;
    }
  }

  function safeJsonStringify(value, space) {
    var seen = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
    try {
      return JSON.stringify(value, function (key, val) {
        if (typeof val === 'function') return '[Function]';
        if (typeof val === 'bigint') return String(val);
        if (val && typeof val === 'object') {
          if (seen) {
            if (seen.has(val)) return '[Circular]';
            seen.add(val);
          }
        }
        return val;
      }, space || 2);
    } catch (e) {
      return String(value);
    }
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatClock(date) {
    var d = date || new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function formatFileStamp(date) {
    var d = date || new Date();
    return String(d.getFullYear()) + pad2(d.getMonth() + 1) + pad2(d.getDate()) +
      '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }

  function formatBytes(bytes) {
    var n = Number(bytes);
    if (!Number.isFinite(n) || n < 0) return '—';
    if (n < 1024) return Math.round(n) + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(2) + ' KB';
    return (n / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function formatStat1(val) {
    var n = Number(val);
    if (!Number.isFinite(n)) return '—';
    return n.toFixed(1);
  }

  function formatInt(val) {
    var n = Number(val);
    if (!Number.isFinite(n)) return '—';
    return String(Math.round(n));
  }

  function clampPct(cur, max) {
    var c = Number(cur);
    var m = Number(max);
    if (!Number.isFinite(c) || !Number.isFinite(m) || m <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((c / m) * 100)));
  }

  function isManagedKey(key) {
    if (typeof key !== 'string') return false;
    for (var i = 0; i < MANAGED_PREFIXES.length; i++) {
      if (key.indexOf(MANAGED_PREFIXES[i]) === 0) return true;
    }
    return false;
  }

  function getPrefixOfKey(key) {
    if (typeof key !== 'string') return 'other';
    for (var i = 0; i < MANAGED_PREFIXES.length; i++) {
      if (key.indexOf(MANAGED_PREFIXES[i]) === 0) {
        return MANAGED_PREFIXES[i].replace(/_$/, '');
      }
    }
    return 'other';
  }

  function notifyGameToast(msg) {
    try {
      if (typeof root.toast === 'function') {
        root.toast(msg);
        return;
      }
      if (typeof root.showToast === 'function') {
        root.showToast(msg);
      }
    } catch (e) {}
  }

  function setFooterStatus(msg) {
    consoleState.statusText = String(msg || '');
    if (consoleState.refs && consoleState.refs.footMsg) {
      consoleState.refs.footMsg.textContent = consoleState.statusText + ' · ' + formatClock();
    }
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs && typeof attrs === 'object') {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var v = attrs[k];
        if (v === undefined || v === null || k === 'title') continue;
        if (k === 'className') {
          node.className = String(v);
        } else if (k === 'text') {
          node.textContent = String(v);
        } else if (k === 'type' || k === 'id' || k === 'value' || k === 'disabled') {
          node[k] = v;
        } else {
          node.setAttribute(k, String(v));
        }
      }
    }
    if (children !== undefined && children !== null) {
      var list = Array.isArray(children) ? children : [children];
      for (var j = 0; j < list.length; j++) {
        var child = list[j];
        if (child === undefined || child === null || child === false) continue;
        if (typeof child === 'string' || typeof child === 'number') {
          node.appendChild(document.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      }
    }
    return node;
  }

  function clearNode(node) {
    if (!node) return;
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function isElementVisible(id) {
    var node = document.getElementById(id);
    return !!(node && !node.classList.contains('hidden'));
  }

  /* ==================== 4. 数据采集器（全只读，防崩溃） ==================== */

  function collectStateSnapshot() {
    var S = root.S && typeof root.S === 'object' ? root.S : null;
    var stageInfo = root.StageDirector && typeof root.StageDirector.getState === 'function'
      ? safeCall(root.StageDirector.getState, root.StageDirector)
      : null;
    var battleState = root.CombatEngine && typeof root.CombatEngine.getBattleState === 'function'
      ? safeCall(root.CombatEngine.getBattleState, root.CombatEngine)
      : (root.CombatEngine && typeof root.CombatEngine.getState === 'function'
        ? safeCall(root.CombatEngine.getState, root.CombatEngine)
        : null);

    var titleVisible = isElementVisible('title-screen');
    var battleVisible = isElementVisible('battle-screen') || !!(battleState && !battleState.over);
    var arenaVisible = isElementVisible('arena-overlay');

    var modeLabel = '未知';
    if (battleVisible) modeLabel = '战斗中';
    else if (arenaVisible) modeLabel = '演武大厅';
    else if (titleVisible) modeLabel = '标题界面';
    else if (S && S.freeRoam) modeLabel = '自由探索';
    else if (S) modeLabel = '剧情演播';

    var sceneId = '—';
    if (battleVisible && battleState && (battleState.id || battleState.stageId)) {
      sceneId = 'battle:' + (battleState.id || battleState.stageId);
    } else if (titleVisible) {
      sceneId = 'title_screen';
    } else if (S && S._stageSave && S._stageSave.sceneId && !S.freeRoam) {
      sceneId = String(S._stageSave.sceneId);
    } else if (S && Array.isArray(S.storyPending) && S.storyPending.length > 0 && !S.freeRoam) {
      sceneId = String(S.storyPending[0]);
    } else if (stageInfo && stageInfo.sceneInstance) {
      sceneId = String(stageInfo.sceneInstance);
    } else if (S && S.freeRoam && S.loc) {
      sceneId = 'roam:' + S.loc;
    }

    var locId = S && S.loc ? String(S.loc) : '—';
    var locName = (root.LOCS && root.LOCS[locId] && root.LOCS[locId].name) ? root.LOCS[locId].name : '';

    var seasonIdx = S && Number.isFinite(Number(S.season)) ? Number(S.season) : -1;
    var todIdx = S && Number.isFinite(Number(S.tod)) ? Number(S.tod) : -1;
    var tierIdx = S && Number.isFinite(Number(S.tier)) ? Number(S.tier) : -1;
    var phaseKey = S && S.phase ? String(S.phase) : '—';
    var phaseText = PHASE_LABEL[phaseKey] ? (PHASE_LABEL[phaseKey] + ' (' + phaseKey + ')') : phaseKey;

    var axes = collectBondAxes(S);
    var causalMeta = collectCausalMeta(S);
    var actors = collectStageActors(stageInfo);
    var roamNpcs = collectRoamNpcs();

    return {
      hasState: !!S,
      modeLabel: modeLabel,
      sceneId: sceneId,
      locId: locId,
      locName: locName,
      bgKey: (stageInfo && stageInfo.bgKey) || (S && S.bg) || '—',
      cgKey: (stageInfo && stageInfo.cgKey) || '',
      ageY: S ? S.ageY : null,
      month: S ? S.month : null,
      day: S ? S.day : null,
      seasonText: SEASONS_LABEL[seasonIdx] !== undefined ? SEASONS_LABEL[seasonIdx] : '—',
      todText: TOD_LABEL[todIdx] !== undefined ? TOD_LABEL[todIdx] : '—',
      phaseKey: phaseKey,
      phaseText: phaseText,
      lv: S ? S.lv : null,
      exp: S ? S.exp : null,
      next: S ? S.next : null,
      tierText: TIER_LABEL[tierIdx] !== undefined ? TIER_LABEL[tierIdx] : '—',
      vitals: S ? {
        hp: S.hp, mhp: S.mhp,
        mp: S.mp, mmp: S.mmp,
        st: S.st, mst: S.mst,
        atk: S.atk, mag: S.mag, pdef: S.pdef, mdef: S.mdef,
        leisure: S.leisure, mood: S.mood
      } : null,
      stats: S && S.stats ? {
        body: S.stats.body,
        mind: S.stats.mind,
        mana: S.stats.mana,
        charm: S.stats.charm
      } : null,
      axes: axes,
      causalMeta: causalMeta,
      actors: actors,
      roamNpcs: roamNpcs
    };
  }

  function collectBondAxes(S) {
    var bd = root.BranchingDirector;
    var list = [];
    for (var i = 0; i < FALLBACK_AXES.length; i++) {
      var fb = FALLBACK_AXES[i];
      var summary = (bd && typeof bd.getAxisSummary === 'function')
        ? safeCall(bd.getAxisSummary, bd, [fb.charId, S])
        : null;
      if (summary && typeof summary === 'object') {
        list.push({
          charId: summary.charId || fb.charId,
          name: summary.name || fb.name,
          leftLabel: summary.leftLabel || fb.leftLabel,
          leftVal: Number(summary.leftVal || 0),
          rightLabel: summary.rightLabel || fb.rightLabel,
          rightVal: Number(summary.rightVal || 0),
          ratio: Number.isFinite(Number(summary.ratio)) ? Number(summary.ratio) : 50,
          dominantLabel: summary.dominantLabel || '静水未分'
        });
      } else {
        var rawPair = (S && S.causal && S.causal.axes && S.causal.axes[fb.charId]) || {};
        var lv = Number(rawPair[fb.leftKey] || 0);
        var rv = Number(rawPair[fb.rightKey] || 0);
        var total = lv + rv;
        var ratio = total === 0 ? 50 : Math.max(4, Math.min(96, Math.round(50 + ((rv - lv) / Math.max(4, total)) * 46)));
        var dom = lv === rv ? '静水未分' : (lv > rv ? fb.leftLabel : fb.rightLabel);
        list.push({
          charId: fb.charId,
          name: fb.name,
          leftLabel: fb.leftLabel,
          leftVal: lv,
          rightLabel: fb.rightLabel,
          rightVal: rv,
          ratio: ratio,
          dominantLabel: dom
        });
      }
    }
    return list;
  }

  function collectCausalMeta(S) {
    var bd = root.BranchingDirector;
    var snap = (bd && typeof bd.getCausalSnapshot === 'function')
      ? safeCall(bd.getCausalSnapshot, bd, [S])
      : (S && S.causal ? S.causal : null);
    var clues = snap && snap.clues ? snap.clues : {};
    var clueKeys = Object.keys(clues);
    var litClues = 0;
    for (var i = 0; i < clueKeys.length; i++) {
      if (clues[clueKeys[i]]) litClues++;
    }
    var echoesCount = (S && S.causal && Array.isArray(S.causal.echoes))
      ? S.causal.echoes.length
      : (snap && Array.isArray(snap.echoes) ? snap.echoes.length : 0);
    var tendency = (bd && typeof bd.getEndingTendency === 'function')
      ? safeCall(bd.getEndingTendency, bd, [S])
      : null;
    var tendencyText = '—';
    if (typeof tendency === 'string') {
      tendencyText = tendency;
    } else if (tendency && typeof tendency === 'object') {
      tendencyText = tendency.title || tendency.label || tendency.name || tendency.id || '—';
    }
    return {
      sourceAvailable: !!bd,
      litClues: litClues,
      totalClues: Math.max(4, clueKeys.length),
      echoesCount: echoesCount,
      tendencyText: tendencyText
    };
  }

  function resolveCharName(id) {
    var chars = root.CHARS;
    if (chars && chars[id]) {
      return chars[id].short || chars[id].name || id;
    }
    return id;
  }

  function collectStageActors(stageInfo) {
    var out = [];
    var seen = Object.create(null);

    if (stageInfo && stageInfo.actors && typeof stageInfo.actors === 'object') {
      var ids = Object.keys(stageInfo.actors);
      for (var i = 0; i < ids.length; i++) {
        var cid = ids[i];
        var info = stageInfo.actors[cid] || {};
        seen[cid] = true;
        out.push({
          id: cid,
          name: resolveCharName(cid),
          seat: info.seat || 'stage',
          emo: info.emo || 'normal',
          isFocus: stageInfo.focusId === cid || stageInfo.speakerId === cid,
          isSpeaker: stageInfo.speakerId === cid
        });
      }
    }

    if (out.length === 0) {
      var slots = ['p-left', 'p-center', 'p-right', 'p-fourth'];
      for (var j = 0; j < slots.length; j++) {
        var node = document.getElementById(slots[j]);
        if (!node || node.classList.contains('hidden')) continue;
        var dataChar = node.getAttribute('data-char');
        if (!dataChar || seen[dataChar]) continue;
        seen[dataChar] = true;
        out.push({
          id: dataChar,
          name: resolveCharName(dataChar),
          seat: slots[j].replace('p-', ''),
          emo: node.getAttribute('data-emo') || 'normal',
          isFocus: node.classList.contains('active') || node.classList.contains('speaking'),
          isSpeaker: node.classList.contains('speaking')
        });
      }
    }

    return out;
  }

  function collectRoamNpcs() {
    if (typeof root.whoIsHere !== 'function') return [];
    var raw = safeCall(root.whoIsHere, root);
    if (!Array.isArray(raw)) return [];
    var list = [];
    for (var i = 0; i < raw.length; i++) {
      var cid = String(raw[i] || '');
      if (!cid) continue;
      list.push({ id: cid, name: resolveCharName(cid) });
    }
    return list;
  }

  function collectFrameSchedulerInfo() {
    var fs = root.FrameScheduler;
    if (!fs || typeof fs !== 'object') {
      return { available: false, raw: null, tasks: [] };
    }
    var raw = null;
    if (typeof fs.getDebugInfo === 'function') {
      raw = safeCall(fs.getDebugInfo, fs);
    } else if (typeof fs.getStatus === 'function') {
      raw = safeCall(fs.getStatus, fs);
    } else if (typeof fs.getSnapshot === 'function') {
      raw = safeCall(fs.getSnapshot, fs);
    }

    var data = raw && typeof raw === 'object' ? raw : {};
    var taskSource = data.tasks || data.activeTasks || data.jobs || data.entries || data.listeners || [];
    var tasks = [];
    if (Array.isArray(taskSource)) {
      tasks = taskSource;
    } else if (taskSource && typeof taskSource === 'object') {
      var tKeys = Object.keys(taskSource);
      for (var i = 0; i < tKeys.length; i++) {
        var entry = taskSource[tKeys[i]];
        if (entry && typeof entry === 'object') {
          tasks.push(Object.assign({ id: tKeys[i] }, entry));
        } else {
          tasks.push({ id: tKeys[i], state: String(entry) });
        }
      }
    }

    var activeCount = Number.isFinite(Number(data.activeTaskCount))
      ? Number(data.activeTaskCount)
      : (Number.isFinite(Number(data.activeCount))
        ? Number(data.activeCount)
        : (Number.isFinite(Number(data.taskCount)) ? Number(data.taskCount) : tasks.length));

    var totalCount = Number.isFinite(Number(data.totalTaskCount))
      ? Number(data.totalTaskCount)
      : tasks.length;

    var timeScale = data.timeScale !== undefined ? data.timeScale
      : (data.slowMoScale !== undefined ? data.slowMoScale
        : (data.scale !== undefined ? data.scale : (data.effectiveScale !== undefined ? data.effectiveScale : 1)));

    var slowMoScale = data.slowMoScale !== undefined ? data.slowMoScale : timeScale;
    var hitStopScale = data.hitStopScale !== undefined ? data.hitStopScale : 1;

    var hitStop = data.hitStopRemainingMs !== undefined ? data.hitStopRemainingMs
      : (data.hitStopRemaining !== undefined ? data.hitStopRemaining
        : (data.hitStopMs !== undefined ? data.hitStopMs
          : (data.hitStop !== undefined ? data.hitStop : (data.hitstopMs !== undefined ? data.hitstopMs : 0))));

    var fps = data.fps !== undefined ? data.fps
      : (data.currentFps !== undefined ? data.currentFps
        : (Number(data.lastRealDt) > 0 ? (1 / Number(data.lastRealDt)) : null));
    var running = data.running !== undefined ? !!data.running : (data.paused !== undefined ? !data.paused : null);

    return {
      available: true,
      raw: data,
      running: running,
      fps: fps,
      frameCount: Number.isFinite(Number(data.frameCount)) ? Number(data.frameCount) : null,
      activeCount: activeCount,
      totalCount: totalCount,
      timeScale: timeScale,
      slowMoScale: slowMoScale,
      hitStopScale: hitStopScale,
      hitStopActive: !!data.hitStopActive || Number(hitStop) > 0,
      hitStop: hitStop,
      tasks: tasks
    };
  }

  function resolvePriorityLabel(prio) {
    var ir = root.InputRouter;
    var table = ir && (ir.PRIORITY || ir.PRIORITIES);
    if (table && typeof table === 'object') {
      var keys = Object.keys(table);
      for (var i = 0; i < keys.length; i++) {
        if (table[keys[i]] === prio) {
          return String(prio) + ' (' + keys[i] + ')';
        }
      }
    }
    return prio !== undefined && prio !== null ? String(prio) : '—';
  }

  function collectInputRouterInfo() {
    var ir = root.InputRouter;
    if (!ir || typeof ir !== 'object') {
      return { available: false, raw: null, stack: [] };
    }
    var raw = null;
    if (typeof ir.getStackSnapshot === 'function') {
      raw = safeCall(ir.getStackSnapshot, ir);
    } else if (typeof ir.getSnapshot === 'function') {
      raw = safeCall(ir.getSnapshot, ir);
    } else if (typeof ir.getStack === 'function') {
      raw = safeCall(ir.getStack, ir);
    }

    var stack = [];
    if (Array.isArray(raw)) {
      stack = raw;
    } else if (raw && typeof raw === 'object') {
      var cand = raw.stack || raw.layers || raw.entries || raw.handlers || [];
      if (Array.isArray(cand)) stack = cand;
    }

    return {
      available: true,
      raw: raw,
      stack: stack
    };
  }

  function collectSpriteLoaderInfo() {
    var sl = root.SpriteLoader;
    var bankKeys = (root.PIXEL_SPRITE_BANK && typeof root.PIXEL_SPRITE_BANK === 'object')
      ? Object.keys(root.PIXEL_SPRITE_BANK)
      : [];

    if (!sl || typeof sl !== 'object') {
      return {
        available: false,
        raw: null,
        loaded: bankKeys.length,
        total: Math.max(22, bankKeys.length),
        loading: 0,
        failed: 0,
        pct: Math.min(100, Math.round((bankKeys.length / Math.max(22, bankKeys.length || 1)) * 100)),
        loadedIds: bankKeys.sort(),
        failedIds: [],
        bankCount: bankKeys.length
      };
    }

    var raw = null;
    if (typeof sl.getStatus === 'function') {
      raw = safeCall(sl.getStatus, sl);
    } else if (typeof sl.getDebugInfo === 'function') {
      raw = safeCall(sl.getDebugInfo, sl);
    } else if (typeof sl.getProgress === 'function') {
      raw = safeCall(sl.getProgress, sl);
    }
    var data = raw && typeof raw === 'object' ? raw : {};

    var loadedIds = Array.isArray(data.loadedIds) ? data.loadedIds
      : (Array.isArray(data.loaded) ? data.loaded
        : (Array.isArray(data.ready) ? data.ready : bankKeys));
    var failedFromApi = typeof sl.getFailedIds === 'function' ? safeCall(sl.getFailedIds, sl) : null;
    var failedIds = Array.isArray(failedFromApi) ? failedFromApi
      : (Array.isArray(data.failedIds) ? data.failedIds
        : (Array.isArray(data.failed) ? data.failed
          : (Array.isArray(data.errors) ? data.errors : [])));
    var loadingIds = Array.isArray(data.loadingIds) ? data.loadingIds
      : (Array.isArray(data.pending) ? data.pending
        : (Array.isArray(data.loading) ? data.loading : []));

    var loadedCount = Number.isFinite(Number(data.loadedCount)) ? Number(data.loadedCount)
      : (typeof data.loaded === 'number' ? data.loaded : loadedIds.length);
    var failedCount = Number.isFinite(Number(data.failedCount)) ? Number(data.failedCount)
      : (typeof data.failed === 'number' ? data.failed : failedIds.length);
    var loadingCount = Number.isFinite(Number(data.loadingCount)) ? Number(data.loadingCount)
      : (typeof data.pending === 'number' ? data.pending
        : (typeof data.loading === 'number' ? data.loading : loadingIds.length));
    var totalCount = Number.isFinite(Number(data.total)) ? Number(data.total)
      : (Number.isFinite(Number(data.totalCount)) ? Number(data.totalCount)
        : Math.max(loadedCount + loadingCount + failedCount, bankKeys.length, 22));
    var pct = Number.isFinite(Number(data.percent)) ? Math.round(Number(data.percent))
      : (Number.isFinite(Number(data.progress))
        ? (Number(data.progress) <= 1 ? Math.round(Number(data.progress) * 100) : Math.round(Number(data.progress)))
        : clampPct(loadedCount, totalCount));

    return {
      available: true,
      raw: data,
      loaded: loadedCount,
      total: totalCount,
      loading: loadingCount,
      failed: failedCount,
      pct: Math.max(0, Math.min(100, pct)),
      loadedIds: loadedIds.slice().sort(),
      failedIds: failedIds.slice(),
      bankCount: bankKeys.length
    };
  }

  function scanManagedLocalStorage() {
    var items = [];
    var totalBytes = 0;
    try {
      var ls = root.localStorage;
      if (ls) {
        for (var i = 0; i < ls.length; i++) {
          var k = ls.key(i);
          if (!isManagedKey(k)) continue;
          var val = '';
          try { val = ls.getItem(k) || ''; } catch (e) {}
          // UTF-16 估算字节（与浏览器配额口径一致）
          var bytes = (k.length + val.length) * 2;
          totalBytes += bytes;
          var validJson = null;
          if (val && (val.charAt(0) === '{' || val.charAt(0) === '[')) {
            try { JSON.parse(val); validJson = true; } catch (e) { validJson = false; }
          }
          items.push({
            key: k,
            prefix: getPrefixOfKey(k),
            bytes: bytes,
            chars: val.length,
            validJson: validJson
          });
        }
      }
    } catch (e) {}
    items.sort(function (a, b) { return b.bytes - a.bytes; });
    return { count: items.length, totalBytes: totalBytes, items: items };
  }

  function collectStorageDiagnostics() {
    var sa = root.StorageAdapter;
    var scanned = scanManagedLocalStorage();
    var shell = root.IndieDesktop || root.DesktopShell || null;
    var isTauri = !!(shell && typeof shell.isTauri === 'function' && safeCall(shell.isTauri, shell));

    if (!sa || typeof sa !== 'object') {
      return {
        available: false,
        raw: null,
        keyCount: scanned.count,
        totalBytes: scanned.totalBytes,
        backupStatus: isTauri ? 'Tauri 本地目录镜像活跃' : 'Web localStorage（手动导出备份）',
        runtime: isTauri ? 'tauri' : 'web',
        items: scanned.items
      };
    }

    var raw = null;
    if (typeof sa.getDiagnostics === 'function') {
      raw = safeCall(sa.getDiagnostics, sa);
    } else if (typeof sa.getStatus === 'function') {
      raw = safeCall(sa.getStatus, sa);
    } else if (typeof sa.diagnose === 'function') {
      raw = safeCall(sa.diagnose, sa);
    }
    var data = raw && typeof raw === 'object' ? raw : {};

    var keyCount = Number.isFinite(Number(data.managedKeyCount)) ? Number(data.managedKeyCount)
      : (Number.isFinite(Number(data.keyCount)) ? Number(data.keyCount)
        : (Number.isFinite(Number(data.count)) ? Number(data.count) : scanned.count));
    var totalBytes = Number.isFinite(Number(data.totalBytes)) ? Number(data.totalBytes)
      : (Number.isFinite(Number(data.usedBytes)) ? Number(data.usedBytes)
        : (Number.isFinite(Number(data.bytes)) ? Number(data.bytes) : scanned.totalBytes));

    var backupStatus = '—';
    if (typeof data.backupStatus === 'string' && data.backupStatus) {
      backupStatus = data.backupStatus;
    } else if (Number.isFinite(Number(data.backupCount))) {
      var degradedNote = data.degradedMemoryOnly ? ' · 内存降级' : (isTauri ? ' · Tauri 镜像' : ' · 正常');
      var errNote = Number(data.errorCount) > 0 ? (' · 错误 ' + data.errorCount) : '';
      backupStatus = '备份键 ' + data.backupCount + ' 项' + degradedNote + errNote;
    } else if (data.backup && typeof data.backup === 'object') {
      var bCount = data.backup.count !== undefined ? (' · ' + data.backup.count + ' 份') : '';
      var bOk = data.backup.healthy === false ? '异常' : (data.backup.enabled === false ? '未启用' : '正常');
      backupStatus = bOk + bCount;
    } else if (data.hasBackup !== undefined) {
      backupStatus = data.hasBackup ? '已建立备份' : '无备份';
    } else if (data.mirrorStatus) {
      backupStatus = String(data.mirrorStatus);
    } else {
      backupStatus = isTauri ? 'Tauri 镜像就绪' : 'Adapter 已挂载';
    }

    var adapterItems = null;
    if (Array.isArray(data.entries)) {
      adapterItems = data.entries.map(function (ent) {
        var statusTag = ent.status || (ent.corrupted ? 'corrupted' : 'ok');
        if (ent.isBackup) statusTag = 'backup · ' + statusTag;
        else if (ent.hasBackup) statusTag = statusTag + ' +bak';
        return {
          key: String(ent.key || ''),
          prefix: getPrefixOfKey(String(ent.key || '')),
          bytes: Number(ent.bytes) || 0,
          chars: Number(ent.chars) || 0,
          statusText: statusTag,
          corrupted: !!ent.corrupted
        };
      });
      adapterItems.sort(function (a, b) { return b.bytes - a.bytes; });
    }

    return {
      available: true,
      raw: data,
      keyCount: keyCount,
      primaryCount: Array.isArray(data.primaryKeys) ? data.primaryKeys.length : null,
      backupCount: Number.isFinite(Number(data.backupCount)) ? Number(data.backupCount) : null,
      totalBytes: totalBytes,
      backupStatus: backupStatus,
      runtime: data.runtime || (isTauri ? 'tauri' : 'web'),
      items: adapterItems || scanned.items
    };
  }

  function getStoryChapters() {
    var list = Array.isArray(root.STORY_CHAPTERS) ? root.STORY_CHAPTERS
      : (Array.isArray(root.__STORY_CHAPTERS) ? root.__STORY_CHAPTERS : []);
    return list;
  }

  function getArenaStages() {
    var ce = root.CombatEngine;
    if (!ce || !ce.STAGES || typeof ce.STAGES !== 'object') return [];
    return Object.keys(ce.STAGES)
      .map(function (k) { return ce.STAGES[k]; })
      .filter(function (x) { return x && x.id; })
      .sort(function (a, b) { return (Number(a.order) || 999) - (Number(b.order) || 999); });
  }

  /* ==================== 5. 快捷测试操作 ==================== */

  function jumpToSelectedChapter() {
    var sel = consoleState.refs && consoleState.refs.chapterSelect;
    if (!sel || !sel.value) {
      setFooterStatus('请先选择目标章节');
      return;
    }
    var sceneId = String(sel.value);
    var scenes = root.SCENES;
    if (scenes && !scenes[sceneId]) {
      setFooterStatus('场景未在 SCENES 注册：' + sceneId);
      notifyGameToast('✦ [DEV] 未找到场景：' + sceneId);
      return;
    }

    // 若当前在战斗或演武大厅中，先安全退出
    try {
      if (root.CombatEngine && typeof root.CombatEngine.getState === 'function' && root.CombatEngine.getState()) {
        if (typeof root.CombatEngine.exitBattle === 'function') {
          root.CombatEngine.exitBattle({ silent: true });
        }
      }
      if (root.CombatEngine && typeof root.CombatEngine.closeArenaHub === 'function') {
        root.CombatEngine.closeArenaHub();
      }
    } catch (e) {}

    // 切出标题页并显示主游戏舞台
    try {
      if (typeof root.show === 'function') {
        root.show('title-screen', 0);
        root.show('panel', 0);
        root.show('game-screen', 1);
      } else {
        var ts = document.getElementById('title-screen');
        var gs = document.getElementById('game-screen');
        if (ts) ts.classList.add('hidden');
        if (gs) gs.classList.remove('hidden');
      }
    } catch (e) {}

    var ok = false;
    if (root.VNUx && typeof root.VNUx.jumpToChapter === 'function') {
      ok = !!safeCall(root.VNUx.jumpToChapter, root.VNUx, [sceneId]);
    }
    if (!ok && typeof root.runScene === 'function') {
      safeCall(root.runScene, root, [sceneId]);
      ok = true;
    }

    if (ok) {
      setFooterStatus('已跳转章节：' + sceneId);
      notifyGameToast('✦ [DEV] 已跳转章节：' + sceneId);
      close();
    } else {
      setFooterStatus('章节跳转失败：未找到 VNUx.jumpToChapter / runScene');
    }
  }

  function launchSelectedArenaStage() {
    var sel = consoleState.refs && consoleState.refs.stageSelect;
    var stageId = sel && sel.value ? String(sel.value) : '';
    var ce = root.CombatEngine;
    if (!ce || typeof ce.startStage !== 'function') {
      setFooterStatus('CombatEngine.startStage 不可用');
      return;
    }
    if (!stageId) {
      var stages = getArenaStages();
      if (stages.length > 0) stageId = stages[0].id;
    }
    if (!stageId) {
      setFooterStatus('未检测到可用演武关卡');
      return;
    }

    try {
      if (typeof ce.closeArenaHub === 'function') ce.closeArenaHub();
    } catch (e) {}

    close();
    var battle = safeCall(ce.startStage, ce, [stageId, { fromArena: true, fullRestore: true }]);
    if (battle) {
      notifyGameToast('✦ [DEV] 已启动演武关卡：' + stageId);
    } else {
      notifyGameToast('✦ [DEV] 启动演武关卡失败：' + stageId);
    }
  }

  function openArenaHubFromDev() {
    var fromTitle = isElementVisible('title-screen');
    close();
    if (root.CombatEngine && typeof root.CombatEngine.openArenaHub === 'function') {
      safeCall(root.CombatEngine.openArenaHub, root.CombatEngine, [{ fromTitle: fromTitle }]);
      return;
    }
    if (typeof root.openArenaHub === 'function') {
      safeCall(root.openArenaHub, root, [{ fromTitle: fromTitle }]);
      return;
    }
    notifyGameToast('✦ [DEV] 演武大厅入口不可用');
  }

  function downloadDiagnosticsJson() {
    var now = new Date();
    var storageDiag = collectStorageDiagnostics();
    var payload = {
      schema: 'vesteria-dev-diagnostics-v1',
      generatedAt: now.toISOString(),
      meta: {
        url: (root.location && root.location.href) || '',
        viewport: {
          innerWidth: root.innerWidth || 0,
          innerHeight: root.innerHeight || 0,
          devicePixelRatio: root.devicePixelRatio || 1
        },
        runtime: storageDiag.runtime,
        userAgent: (root.navigator && root.navigator.userAgent) || ''
      },
      state: collectStateSnapshot(),
      frameScheduler: collectFrameSchedulerInfo(),
      inputRouter: collectInputRouterInfo(),
      spriteLoader: collectSpriteLoaderInfo(),
      storage: storageDiag
    };

    var filename = 'vesteria-dev-diagnostics-' + formatFileStamp(now) + '.json';
    var ok = triggerJsonDownload(filename, payload);
    if (ok) {
      setFooterStatus('已下载诊断 JSON：' + filename);
      notifyGameToast('✦ [DEV] 已下载工程诊断快照');
    } else {
      setFooterStatus('诊断 JSON 下载失败（环境不支持 Blob 下载）');
    }
  }

  function triggerExportSavesZip() {
    if (root.IndieDesktop && typeof root.IndieDesktop.exportSavesZip === 'function') {
      safeCall(root.IndieDesktop.exportSavesZip, root.IndieDesktop);
      setFooterStatus('已调用 IndieDesktop.exportSavesZip()');
      return;
    }
    if (root.DesktopShell && typeof root.DesktopShell.exportSavesZip === 'function') {
      safeCall(root.DesktopShell.exportSavesZip, root.DesktopShell);
      setFooterStatus('已调用 DesktopShell.exportSavesZip()');
      return;
    }

    // 兜底导出全部受管 localStorage 键值
    var stores = {};
    var count = 0;
    try {
      var ls = root.localStorage;
      if (ls) {
        for (var i = 0; i < ls.length; i++) {
          var k = ls.key(i);
          if (!isManagedKey(k)) continue;
          stores[k] = ls.getItem(k);
          count++;
        }
      }
    } catch (e) {}

    var now = new Date();
    var filename = 'vesteria-saves-' + formatFileStamp(now) + '.json';
    var ok = triggerJsonDownload(filename, {
      schema: 'vesteria-indie-save-bundle-v1',
      game: '转生千金～到了异世界就要悠闲地生活',
      exportedAt: now.toISOString(),
      runtime: 'web-fallback',
      stores: stores
    });
    if (ok) {
      setFooterStatus('已回退导出 ' + count + ' 项受管存档：' + filename);
      notifyGameToast('✦ [DEV] 已导出受管存档备份（' + count + ' 项）');
    } else {
      setFooterStatus('存档导出失败：未找到 IndieDesktop / Blob API');
    }
  }

  function triggerJsonDownload(filename, data) {
    try {
      if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        return false;
      }
      var text = safeJsonStringify(data, 2);
      var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      setTimeout(function () {
        try { document.body.removeChild(link); } catch (e) {}
        try { URL.revokeObjectURL(url); } catch (e) {}
      }, 150);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ==================== 6. InputRouter 集成与快捷键门控 ==================== */

  function resolveModalEscapePriority(router) {
    if (!router || typeof router !== 'object') return 'MODAL_ESCAPE';
    if (router.PRIORITY && router.PRIORITY.MODAL_ESCAPE !== undefined) return router.PRIORITY.MODAL_ESCAPE;
    if (router.PRIORITIES && router.PRIORITIES.MODAL_ESCAPE !== undefined) return router.PRIORITIES.MODAL_ESCAPE;
    if (router.LAYERS && router.LAYERS.MODAL_ESCAPE !== undefined) return router.LAYERS.MODAL_ESCAPE;
    if (router.LEVELS && router.LEVELS.MODAL_ESCAPE !== undefined) return router.LEVELS.MODAL_ESCAPE;
    if (router.MODAL_ESCAPE !== undefined) return router.MODAL_ESCAPE;
    return 'MODAL_ESCAPE';
  }

  function handleRouterKeyEvent(ev, ctx) {
    if (!ev || ev === consoleState.lastHandledKeyEvent) return false;
    var key = String(ev.key || '');
    if (key === 'Escape' && consoleState.open) {
      consoleState.lastHandledKeyEvent = ev;
      if (ctx && typeof ctx.consume === 'function') {
        ctx.consume({ preventDefault: true });
      } else {
        if (typeof ev.preventDefault === 'function') ev.preventDefault();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        else if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
      }
      close();
      return true;
    }
    if (key === 'F9' && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      consoleState.lastHandledKeyEvent = ev;
      if (ctx && typeof ctx.consume === 'function') {
        ctx.consume({ preventDefault: true });
      } else {
        if (typeof ev.preventDefault === 'function') ev.preventDefault();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        else if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
      }
      toggle();
      return true;
    }
    return false;
  }

  function buildRouterCleanup(router, token) {
    return function () {
      try {
        if (typeof token === 'function') {
          token();
          return;
        }
        if (token && typeof token.dispose === 'function') {
          token.dispose();
          return;
        }
        if (token && typeof token.unregister === 'function') {
          token.unregister();
          return;
        }
        if (typeof router.unregister === 'function') {
          router.unregister(ROUTER_LAYER_ID);
          return;
        }
        if (typeof router.pop === 'function') {
          router.pop(ROUTER_LAYER_ID);
          return;
        }
        if (typeof router.remove === 'function') {
          router.remove(ROUTER_LAYER_ID);
        }
      } catch (e) {}
    };
  }

  function mountInputRouterLayer() {
    unmountInputRouterLayer();
    var router = root.InputRouter;
    if (!router || typeof router !== 'object') return;

    var priority = resolveModalEscapePriority(router);
    var descriptor = {
      id: ROUTER_LAYER_ID,
      name: 'DevConsole',
      layer: 'MODAL_ESCAPE',
      priority: priority,
      keys: ['Escape', 'F9'],
      allowEditable: false,
      allowEscapeInEditable: true,
      isActive: function () { return consoleState.open; },
      handler: handleRouterKeyEvent,
      onKeyDown: handleRouterKeyEvent
    };

    try {
      var token = null;
      if (typeof router.register === 'function') {
        if (router.register.length >= 2) {
          token = router.register(ROUTER_LAYER_ID, descriptor);
        } else {
          token = router.register(descriptor);
        }
        consoleState.routerCleanup = buildRouterCleanup(router, token);
        return;
      }
      if (typeof router.push === 'function') {
        token = router.push.length >= 2 ? router.push(ROUTER_LAYER_ID, descriptor) : router.push(descriptor);
        consoleState.routerCleanup = buildRouterCleanup(router, token);
      }
    } catch (e) {
      try {
        if (typeof router.register === 'function') {
          consoleState.routerCleanup = buildRouterCleanup(router, router.register(descriptor));
        }
      } catch (e2) {}
    }
  }

  function unmountInputRouterLayer() {
    if (typeof consoleState.routerCleanup === 'function') {
      var fn = consoleState.routerCleanup;
      consoleState.routerCleanup = null;
      fn();
    }
  }

  function onGlobalKeyDown(ev) {
    if (!ev) return;
    if (ev === consoleState.lastHandledKeyEvent) return;
    var key = String(ev.key || '');
    if (key === 'F9' && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      consoleState.lastHandledKeyEvent = ev;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      toggle();
      return;
    }
    if (key === 'Escape' && consoleState.open) {
      consoleState.lastHandledKeyEvent = ev;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      close();
    }
  }

  /* ==================== 7. DOM 构建（懒加载，零内联事件/零原生 title） ==================== */

  function ensureConsoleDOM() {
    if (consoleState.overlayEl) return consoleState.overlayEl;

    var shellEnv = (root.IndieDesktop || root.DesktopShell);
    var isTauri = !!(shellEnv && typeof shellEnv.isTauri === 'function' && safeCall(shellEnv.isTauri, shellEnv));

    var overlay = el('div', {
      id: 'dev-console-overlay',
      className: 'dc-overlay',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': '工程调试台',
      'aria-hidden': 'true'
    });

    var shell = el('div', { className: 'dc-shell' });

    // --- 顶栏 ---
    var autoBtn = el('button', {
      type: 'button',
      className: 'dc-btn is-ghost is-active',
      'aria-pressed': 'true',
      'data-indie-tip': '开启或暂停 500ms 自动刷新只读诊断数据',
      text: '自动刷新 · 开'
    });
    var refreshBtn = el('button', {
      type: 'button',
      className: 'dc-btn is-ghost',
      'data-indie-tip': '立即重新采样全部页签诊断数据',
      text: '刷新'
    });
    var closeBtn = el('button', {
      type: 'button',
      className: 'dc-btn is-close',
      'data-indie-tip': '关闭工程调试台（快捷键 Esc 或 F9）',
      text: '关闭 (Esc)'
    });

    var header = el('div', { className: 'dc-header' }, [
      el('div', { className: 'dc-brand' }, [
        el('span', { className: 'dc-diamond', 'aria-hidden': 'true' }),
        el('div', { className: 'dc-title-wrap' }, [
          el('h2', { className: 'dc-title', text: '工程调试台' }),
          el('span', { className: 'dc-subtitle', text: 'DEV CONSOLE · F9' }),
          el('span', {
            className: 'dc-env-tag',
            'data-indie-tip': '当前已通过开发态门禁激活，正式版不会加载此界面',
            text: isTauri ? 'TAURI · DEV' : 'WEB · DEV'
          })
        ])
      ]),
      el('div', { className: 'dc-header-actions' }, [autoBtn, refreshBtn, closeBtn])
    ]);

    // --- 三页签导航 ---
    var tabDefs = [
      { id: 'state', idx: '01', label: '状态与剧情', tip: '查看当前场景、四维属性、5 轴羁绊、在场角色并跳转章节' },
      { id: 'runtime', idx: '02', label: '时钟与输入', tip: '诊断 FrameScheduler、InputRouter、SpriteLoader 并启动演武测试' },
      { id: 'storage', idx: '03', label: '存储与存档', tip: '检查 StorageAdapter 受管键占用、下载诊断 JSON 与导出存档' }
    ];
    var tabButtons = {};
    var tabsBar = el('div', { className: 'dc-tabs', role: 'tablist', 'aria-label': '调试台功能页签' });
    for (var i = 0; i < tabDefs.length; i++) {
      var td = tabDefs[i];
      var tb = el('button', {
        type: 'button',
        className: 'dc-tab' + (td.id === consoleState.activeTab ? ' is-active' : ''),
        role: 'tab',
        'aria-selected': td.id === consoleState.activeTab ? 'true' : 'false',
        'data-dc-tab': td.id,
        'data-indie-tip': td.tip
      }, [
        el('span', { className: 'dc-tab-idx', text: td.idx }),
        el('span', { text: td.label })
      ]);
      tabButtons[td.id] = tb;
      tabsBar.appendChild(tb);
    }

    // --- 页签 1：状态与剧情 ---
    var stateSceneGrid = el('div', { className: 'dc-kv-grid allow-select' });
    var stateVitalsRow = el('div', { className: 'dc-vitals-row allow-select' });
    var stateStatsGrid = el('div', { className: 'dc-kv-grid allow-select' });
    var stateCombatMeta = el('div', { className: 'dc-sec-meta allow-select' });
    var stateAxesList = el('div', { className: 'dc-axes-list allow-select' });
    var stateCausalFoot = el('div', { className: 'dc-causal-foot allow-select' });
    var stateActorsStrip = el('div', { className: 'dc-actor-strip allow-select' });
    var stateActorsMeta = el('div', { className: 'dc-sec-meta allow-select' });

    var chapterSelect = el('select', {
      className: 'dc-select',
      'aria-label': '选择 STORY_CHAPTERS 目标章节',
      'data-indie-tip': '从 STORY_CHAPTERS 中选择要跳转测试的剧情章节'
    });
    var chapterJumpBtn = el('button', {
      type: 'button',
      className: 'dc-btn is-primary',
      'data-indie-tip': '准备对应章节状态、跳转播放并自动关闭调试台',
      text: '跳转章节'
    });
    var chapterRefreshBtn = el('button', {
      type: 'button',
      className: 'dc-btn',
      'data-indie-tip': '重新读取状态与章节列表',
      text: '刷新状态'
    });

    var panelState = el('div', { className: 'dc-panel is-active', role: 'tabpanel', 'data-dc-panel': 'state' }, [
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: '场景与时间轴' }),
          el('span', { className: 'dc-sec-meta', text: '只读实时映射 window.S' })
        ]),
        stateSceneGrid
      ]),
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: '生命 / 魔力 / 体力 与 养成四维' }),
          stateCombatMeta
        ]),
        stateVitalsRow,
        stateStatsGrid
      ]),
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: '5 轴羁绊天平（BranchingDirector）' }),
          el('span', { className: 'dc-sec-meta', text: '左极 ◄───► 右极' })
        ]),
        stateAxesList,
        stateCausalFoot
      ]),
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: '舞台当前在场角色' }),
          stateActorsMeta
        ]),
        stateActorsStrip
      ]),
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: '章节快捷跳转（STORY_CHAPTERS）' }),
          el('span', { className: 'dc-sec-meta', text: '走 VNUx.jumpToChapter / runScene' })
        ]),
        el('div', { className: 'dc-toolbar' }, [chapterSelect, chapterJumpBtn, chapterRefreshBtn])
      ])
    ]);

    // --- 页签 2：时钟与输入 ---
    var fsStatusBadge = el('span', { className: 'dc-status is-muted', text: '探测中' });
    var fsKvGrid = el('div', { className: 'dc-kv-grid allow-select' });
    var fsTasksWrap = el('div', { className: 'dc-table-wrap allow-select' });
    var fsRawPre = el('pre', { className: 'dc-pre allow-select' });

    var irStatusBadge = el('span', { className: 'dc-status is-muted', text: '探测中' });
    var irTableWrap = el('div', { className: 'dc-table-wrap allow-select' });
    var irRawPre = el('pre', { className: 'dc-pre allow-select' });

    var slStatusBadge = el('span', { className: 'dc-status is-muted', text: '探测中' });
    var slKvGrid = el('div', { className: 'dc-kv-grid allow-select' });
    var slProgressText = el('span', { className: 'dc-mono', text: '0%' });
    var slProgressFill = el('div', { className: 'dc-bar-fill' });
    var slSpriteTags = el('div', { className: 'dc-sprite-list allow-select' });

    var stageSelect = el('select', {
      className: 'dc-select',
      'aria-label': '选择演武测试关卡',
      'data-indie-tip': '选择 CombatEngine.STAGES 中的任意演武关卡'
    });
    var stageStartBtn = el('button', {
      type: 'button',
      className: 'dc-btn is-primary',
      'data-indie-tip': '直接启动所选演武关卡并满状态开战',
      text: '直接开战测试'
    });
    var arenaOpenBtn = el('button', {
      type: 'button',
      className: 'dc-btn',
      'data-indie-tip': '打开演武大厅选择整备与法杖配置',
      text: '打开演武大厅'
    });

    var panelRuntime = el('div', { className: 'dc-panel', role: 'tabpanel', 'data-dc-panel': 'runtime' }, [
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: 'FrameScheduler 帧调度与慢镜/顿帧' }),
          fsStatusBadge
        ]),
        fsKvGrid,
        fsTasksWrap,
        el('details', { className: 'dc-pre-details' }, [
          el('summary', { className: 'dc-pre-summary', text: '展开原始 getDebugInfo() 快照' }),
          fsRawPre
        ])
      ]),
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: 'InputRouter 按键焦点栈' }),
          irStatusBadge
        ]),
        irTableWrap,
        el('details', { className: 'dc-pre-details' }, [
          el('summary', { className: 'dc-pre-summary', text: '展开原始 getStackSnapshot() 快照' }),
          irRawPre
        ])
      ]),
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: 'SpriteLoader 像素骨骼加载进度' }),
          slStatusBadge
        ]),
        slKvGrid,
        el('div', { className: 'dc-progress-wrap' }, [
          el('div', { className: 'dc-progress-head' }, [
            el('span', { text: '像素骨骼资源就绪率' }),
            slProgressText
          ]),
          el('div', { className: 'dc-bar-track' }, [slProgressFill])
        ]),
        slSpriteTags
      ]),
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: '演武关卡快捷测试入口' }),
          el('span', { className: 'dc-sec-meta', text: 'CombatEngine.startStage' })
        ]),
        el('div', { className: 'dc-toolbar' }, [stageSelect, stageStartBtn, arenaOpenBtn])
      ])
    ]);

    // --- 页签 3：存储与存档 ---
    var stStatusBadge = el('span', { className: 'dc-status is-muted', text: '探测中' });
    var stKvGrid = el('div', { className: 'dc-kv-grid dc-cols-3 allow-select' });
    var stTableWrap = el('div', { className: 'dc-table-wrap allow-select' });
    var stRawPre = el('pre', { className: 'dc-pre allow-select' });

    var downloadDiagBtn = el('button', {
      type: 'button',
      className: 'dc-btn is-primary',
      'data-indie-tip': '打包当前状态、时钟/输入与存储诊断为 JSON 文件下载',
      text: '下载诊断 JSON'
    });
    var exportSavesBtn = el('button', {
      type: 'button',
      className: 'dc-btn',
      'data-indie-tip': '调用 IndieDesktop / DesktopShell.exportSavesZip() 导出受管存档备份',
      text: '导出存档备份 (exportSavesZip)'
    });
    var storageRefreshBtn = el('button', {
      type: 'button',
      className: 'dc-btn',
      'data-indie-tip': '重新扫描受管存档键与 StorageAdapter 诊断数据',
      text: '刷新存储诊断'
    });

    var panelStorage = el('div', { className: 'dc-panel', role: 'tabpanel', 'data-dc-panel': 'storage' }, [
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: 'StorageAdapter 受管存储诊断' }),
          stStatusBadge
        ]),
        stKvGrid
      ]),
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: '诊断与存档导出操作' }),
          el('span', { className: 'dc-sec-meta', text: '前缀：ojousama_ / vn_ / ves_ / combat_ / codex_' })
        ]),
        el('div', { className: 'dc-toolbar' }, [downloadDiagBtn, exportSavesBtn, storageRefreshBtn])
      ]),
      el('section', { className: 'dc-section' }, [
        el('div', { className: 'dc-sec-head' }, [
          el('h3', { className: 'dc-sec-title', text: '受管键体积明细表（按字节降序）' }),
          el('span', { className: 'dc-sec-meta', text: '只读扫描，不改写任何存档' })
        ]),
        stTableWrap,
        el('details', { className: 'dc-pre-details' }, [
          el('summary', { className: 'dc-pre-summary', text: '展开原始 getDiagnostics() 快照' }),
          stRawPre
        ])
      ])
    ]);

    var body = el('div', { className: 'dc-body' }, [panelState, panelRuntime, panelStorage]);

    // --- 底部状态条 ---
    var footMsg = el('span', { className: 'dc-foot-msg', text: consoleState.statusText });
    var footer = el('div', { className: 'dc-footer' }, [
      footMsg,
      el('span', { className: 'dc-foot-kbd', text: 'F9 开关 · Esc 关闭 · 开发态独占' })
    ]);

    shell.appendChild(header);
    shell.appendChild(tabsBar);
    shell.appendChild(body);
    shell.appendChild(footer);
    overlay.appendChild(shell);

    // --- 事件绑定（100% addEventListener，零内联事件） ---
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) {
        close();
      }
    });

    // 阻止面板内非快捷键冒泡到底层游戏输入
    shell.addEventListener('keydown', function (ev) {
      if (ev.key !== 'F9' && ev.key !== 'Escape') {
        ev.stopPropagation();
      }
    });

    closeBtn.addEventListener('click', function () {
      close();
    });

    refreshBtn.addEventListener('click', function () {
      renderAll(true);
      setFooterStatus('已手动刷新全量快照');
    });

    autoBtn.addEventListener('click', function () {
      consoleState.autoRefresh = !consoleState.autoRefresh;
      autoBtn.classList.toggle('is-active', consoleState.autoRefresh);
      autoBtn.setAttribute('aria-pressed', consoleState.autoRefresh ? 'true' : 'false');
      autoBtn.textContent = consoleState.autoRefresh ? '自动刷新 · 开' : '自动刷新 · 关';
      syncAutoRefreshTimer();
      setFooterStatus(consoleState.autoRefresh ? '已开启 500ms 自动刷新' : '已暂停自动刷新');
    });

    tabsBar.addEventListener('click', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest('[data-dc-tab]') : null;
      if (!target) return;
      var tabId = target.getAttribute('data-dc-tab');
      if (tabId) switchTab(tabId);
    });

    chapterJumpBtn.addEventListener('click', jumpToSelectedChapter);
    chapterRefreshBtn.addEventListener('click', function () {
      renderStateTab(true);
      setFooterStatus('已刷新状态与章节列表');
    });

    stageStartBtn.addEventListener('click', launchSelectedArenaStage);
    arenaOpenBtn.addEventListener('click', openArenaHubFromDev);

    downloadDiagBtn.addEventListener('click', downloadDiagnosticsJson);
    exportSavesBtn.addEventListener('click', triggerExportSavesZip);
    storageRefreshBtn.addEventListener('click', function () {
      renderStorageTab();
      setFooterStatus('已刷新存储诊断');
    });

    document.body.appendChild(overlay);

    consoleState.overlayEl = overlay;
    consoleState.refs = {
      tabButtons: tabButtons,
      panels: { state: panelState, runtime: panelRuntime, storage: panelStorage },
      footMsg: footMsg,
      stateSceneGrid: stateSceneGrid,
      stateVitalsRow: stateVitalsRow,
      stateStatsGrid: stateStatsGrid,
      stateCombatMeta: stateCombatMeta,
      stateAxesList: stateAxesList,
      stateCausalFoot: stateCausalFoot,
      stateActorsStrip: stateActorsStrip,
      stateActorsMeta: stateActorsMeta,
      chapterSelect: chapterSelect,
      fsStatusBadge: fsStatusBadge,
      fsKvGrid: fsKvGrid,
      fsTasksWrap: fsTasksWrap,
      fsRawPre: fsRawPre,
      irStatusBadge: irStatusBadge,
      irTableWrap: irTableWrap,
      irRawPre: irRawPre,
      slStatusBadge: slStatusBadge,
      slKvGrid: slKvGrid,
      slProgressText: slProgressText,
      slProgressFill: slProgressFill,
      slSpriteTags: slSpriteTags,
      stageSelect: stageSelect,
      stStatusBadge: stStatusBadge,
      stKvGrid: stKvGrid,
      stTableWrap: stTableWrap,
      stRawPre: stRawPre
    };

    return overlay;
  }

  function switchTab(tabId) {
    if (!consoleState.refs || !consoleState.refs.panels[tabId]) return;
    consoleState.activeTab = tabId;
    var tabIds = Object.keys(consoleState.refs.panels);
    for (var i = 0; i < tabIds.length; i++) {
      var id = tabIds[i];
      var active = id === tabId;
      consoleState.refs.panels[id].classList.toggle('is-active', active);
      var btn = consoleState.refs.tabButtons[id];
      if (btn) {
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      }
    }
    renderActiveTab(true);
  }

  /* ==================== 8. 三页签渲染逻辑 ==================== */

  function makeKv(label, value, sub, valClass) {
    return el('div', { className: 'dc-kv' }, [
      el('div', { className: 'dc-kv-label', text: label }),
      el('div', { className: 'dc-kv-val' + (valClass ? ' ' + valClass : ''), text: value }),
      sub ? el('div', { className: 'dc-kv-sub', text: sub }) : null
    ]);
  }

  function makeVitalBar(kindClass, name, cur, max) {
    var pct = clampPct(cur, max);
    var fill = el('div', { className: 'dc-bar-fill' });
    fill.style.width = pct + '%';
    return el('div', { className: 'dc-vital-item ' + kindClass }, [
      el('div', { className: 'dc-vital-top' }, [
        el('span', { className: 'dc-vital-name', text: name }),
        el('span', { className: 'dc-vital-num', text: formatInt(cur) + ' / ' + formatInt(max) })
      ]),
      el('div', { className: 'dc-bar-track' }, [fill])
    ]);
  }

  function populateChapterOptions(force, currentSceneId) {
    var sel = consoleState.refs.chapterSelect;
    if (!sel) return;
    if (!force && document.activeElement === sel) return;

    var chapters = getStoryChapters();
    var sig = chapters.map(function (c) { return c && c.id ? c.id : ''; }).join('|');
    if (!force && sig === consoleState.lastChapterSig && sel.options.length > 0) return;

    var prevVal = sel.value;
    consoleState.lastChapterSig = sig;
    clearNode(sel);

    if (!chapters.length) {
      sel.appendChild(el('option', { value: '', text: '（未检测到 STORY_CHAPTERS）' }));
      return;
    }

    for (var i = 0; i < chapters.length; i++) {
      var ch = chapters[i];
      if (!ch || !ch.id) continue;
      var idxStr = pad2(i + 1);
      var volPrefix = ch.vol ? (ch.vol + ' · ') : '';
      var label = '[' + idxStr + '] ' + volPrefix + (ch.title || ch.id) + ' (' + ch.id + ')';
      sel.appendChild(el('option', { value: ch.id, text: label }));
    }

    if (prevVal && sel.querySelector('option[value="' + prevVal.replace(/"/g, '\\"') + '"]')) {
      sel.value = prevVal;
    } else if (currentSceneId && sel.querySelector('option[value="' + currentSceneId.replace(/"/g, '\\"') + '"]')) {
      sel.value = currentSceneId;
    }
  }

  function populateStageOptions(force) {
    var sel = consoleState.refs.stageSelect;
    if (!sel) return;
    if (!force && document.activeElement === sel) return;

    var stages = getArenaStages();
    var sig = stages.map(function (s) { return s.id; }).join('|');
    if (!force && sig === consoleState.lastStageSig && sel.options.length > 0) return;

    var prevVal = sel.value;
    consoleState.lastStageSig = sig;
    clearNode(sel);

    if (!stages.length) {
      sel.appendChild(el('option', { value: '', text: '（未检测到 CombatEngine.STAGES）' }));
      return;
    }

    for (var i = 0; i < stages.length; i++) {
      var st = stages[i];
      var ord = st.order !== undefined ? ('Act ' + pad2(st.order) + ' · ') : '';
      var label = ord + (st.title || st.id) + ' (' + st.id + ')';
      sel.appendChild(el('option', { value: st.id, text: label }));
    }

    if (prevVal && sel.querySelector('option[value="' + prevVal.replace(/"/g, '\\"') + '"]')) {
      sel.value = prevVal;
    }
  }

  function renderStateTab(forceDropdown) {
    var refs = consoleState.refs;
    var snap = collectStateSnapshot();

    // 1. 场景与时间轴
    clearNode(refs.stateSceneGrid);
    var dateSub = snap.hasState
      ? ((snap.month || '—') + '月' + (snap.day || '—') + '日 · ' + snap.todText)
      : '尚未进入主状态';
    refs.stateSceneGrid.appendChild(makeKv('当前场景 ID', snap.sceneId, '界面态：' + snap.modeLabel, 'is-accent'));
    refs.stateSceneGrid.appendChild(makeKv('年龄 / 季节', snap.hasState ? (snap.ageY + ' 岁 · ' + snap.seasonText + '季') : '—', dateSub));
    refs.stateSceneGrid.appendChild(makeKv('剧情阶段', snap.phaseText, snap.hasState ? ('Lv.' + formatInt(snap.lv) + ' · 等阶 ' + snap.tierText) : '—', 'is-gold'));
    refs.stateSceneGrid.appendChild(makeKv('当前地点', snap.locId, snap.locName || '无地点映射'));

    // 2. 生命 / 魔力 / 体力 与 四维
    clearNode(refs.stateVitalsRow);
    clearNode(refs.stateStatsGrid);
    if (snap.vitals) {
      refs.stateVitalsRow.appendChild(makeVitalBar('is-hp', '生命 HP', snap.vitals.hp, snap.vitals.mhp));
      refs.stateVitalsRow.appendChild(makeVitalBar('is-mp', '魔力 MP', snap.vitals.mp, snap.vitals.mmp));
      refs.stateVitalsRow.appendChild(makeVitalBar('is-st', '体力 ST', snap.vitals.st, snap.vitals.mst));
      refs.stateCombatMeta.textContent =
        '物攻 ' + formatInt(snap.vitals.atk) +
        ' · 魔攻 ' + formatInt(snap.vitals.mag) +
        ' · 物防 ' + formatInt(snap.vitals.pdef) +
        ' · 魔防 ' + formatInt(snap.vitals.mdef) +
        ' · 悠闲 ' + formatInt(snap.vitals.leisure);
    } else {
      refs.stateVitalsRow.appendChild(el('div', { className: 'dc-empty', text: 'window.S 尚未初始化' }));
      refs.stateCombatMeta.textContent = '—';
    }

    var st = snap.stats || {};
    refs.stateStatsGrid.appendChild(makeKv('体魄 Body', formatStat1(st.body), '上限 999'));
    refs.stateStatsGrid.appendChild(makeKv('心智 Mind', formatStat1(st.mind), '上限 999'));
    refs.stateStatsGrid.appendChild(makeKv('魔力 Mana', formatStat1(st.mana), '上限 999', 'is-accent'));
    refs.stateStatsGrid.appendChild(makeKv('魅力 Charm', formatStat1(st.charm), '上限 999'));

    // 3. 5 轴羁绊值（来自 BranchingDirector）
    clearNode(refs.stateAxesList);
    for (var i = 0; i < snap.axes.length; i++) {
      var ax = snap.axes[i];
      var marker = el('span', { className: 'dc-axis-marker' });
      marker.style.left = Math.max(4, Math.min(96, ax.ratio)) + '%';

      refs.stateAxesList.appendChild(el('div', {
        className: 'dc-axis-row',
        'data-indie-tip': ax.name + '：' + ax.leftLabel + ' ' + ax.leftVal + ' vs ' + ax.rightLabel + ' ' + ax.rightVal + '（当前倾向：' + ax.dominantLabel + '）'
      }, [
        el('span', { className: 'dc-axis-char', text: ax.name }),
        el('span', { className: 'dc-axis-pole' }, [
          el('span', { text: ax.leftLabel }),
          el('span', { className: 'dc-axis-val', text: String(ax.leftVal) })
        ]),
        el('div', { className: 'dc-axis-track' }, [
          el('span', { className: 'dc-axis-mid' }),
          marker
        ]),
        el('span', { className: 'dc-axis-pole is-right' }, [
          el('span', { text: ax.rightLabel }),
          el('span', { className: 'dc-axis-val', text: String(ax.rightVal) })
        ]),
        el('span', { className: 'dc-axis-dom', text: ax.dominantLabel })
      ]));
    }

    clearNode(refs.stateCausalFoot);
    var cm = snap.causalMeta;
    refs.stateCausalFoot.appendChild(el('span', {}, [
      '数据源：',
      el('strong', { text: cm.sourceAvailable ? 'BranchingDirector' : 'S.causal 回退' })
    ]));
    refs.stateCausalFoot.appendChild(el('span', {}, [
      '暗线拼图：',
      el('strong', { text: cm.litClues + ' / ' + cm.totalClues })
    ]));
    refs.stateCausalFoot.appendChild(el('span', {}, [
      '往昔回声：',
      el('strong', { text: String(cm.echoesCount) })
    ]));
    refs.stateCausalFoot.appendChild(el('span', {}, [
      '终局倾向：',
      el('strong', { text: cm.tendencyText })
    ]));

    // 4. 舞台当前在场角色
    clearNode(refs.stateActorsStrip);
    var bgSummary = '背景 ' + snap.bgKey + (snap.cgKey ? (' · CG ' + snap.cgKey) : '');
    refs.stateActorsMeta.textContent = bgSummary;

    if (snap.actors.length > 0) {
      for (var a = 0; a < snap.actors.length; a++) {
        var ac = snap.actors[a];
        refs.stateActorsStrip.appendChild(el('div', {
          className: 'dc-actor-item' + (ac.isFocus ? ' is-focus' : ''),
          'data-indie-tip': (ac.isSpeaker ? '当前说话人 · ' : '') + '槽位 ' + ac.seat + ' · 表情 ' + ac.emo
        }, [
          el('strong', { text: ac.name }),
          el('span', { className: 'dc-actor-id', text: ac.id }),
          el('span', { className: 'dc-actor-seat', text: ac.seat }),
          el('span', { className: 'dc-actor-emo', text: ac.emo })
        ]));
      }
    } else if (snap.roamNpcs.length > 0) {
      for (var r = 0; r < snap.roamNpcs.length; r++) {
        var npc = snap.roamNpcs[r];
        refs.stateActorsStrip.appendChild(el('div', {
          className: 'dc-actor-item',
          'data-indie-tip': '当前自由探索地点可互动角色'
        }, [
          el('strong', { text: npc.name }),
          el('span', { className: 'dc-actor-id', text: npc.id }),
          el('span', { className: 'dc-actor-seat', text: 'roam' })
        ]));
      }
    } else {
      refs.stateActorsStrip.appendChild(el('div', { className: 'dc-empty', text: '当前舞台无立绘角色在场' }));
    }

    // 5. 章节跳转下拉
    populateChapterOptions(!!forceDropdown, snap.sceneId);
  }

  function renderRuntimeTab(forceDropdown) {
    var refs = consoleState.refs;

    // 1. FrameScheduler.getDebugInfo()
    var fs = collectFrameSchedulerInfo();
    refs.fsStatusBadge.className = 'dc-status ' + (fs.available ? 'is-ok' : 'is-warn');
    refs.fsStatusBadge.textContent = fs.available
      ? (fs.running === false ? '已挂载 · 暂停' : '已挂载 · 运行中')
      : '未挂载（等待接入）';

    clearNode(refs.fsKvGrid);
    clearNode(refs.fsTasksWrap);
    if (fs.available) {
      var scaleNum = Number(fs.timeScale);
      var scaleText = Number.isFinite(scaleNum) ? (scaleNum.toFixed(2) + '×') : String(fs.timeScale);
      var slowMoNum = Number(fs.slowMoScale);
      var hitStopScaleNum = Number(fs.hitStopScale);
      var hitStopNum = Number(fs.hitStop);
      var hitStopText = Number.isFinite(hitStopNum) ? (Math.round(hitStopNum) + ' ms') : String(fs.hitStop);
      var fpsText = fs.fps !== null && Number.isFinite(Number(fs.fps)) ? (Number(fs.fps).toFixed(1) + ' FPS') : '—';
      var scaleSub = 'slowMo ' + (Number.isFinite(slowMoNum) ? slowMoNum.toFixed(2) + '×' : '—') +
        ' · hitStop ' + (Number.isFinite(hitStopScaleNum) ? hitStopScaleNum.toFixed(2) + '×' : '—');

      refs.fsKvGrid.appendChild(makeKv('活跃 / 总任务', fs.activeCount + ' / ' + fs.totalCount, fs.frameCount !== null ? ('累计帧 #' + fs.frameCount) : 'FrameScheduler'));
      refs.fsKvGrid.appendChild(makeKv('综合时间倍率', scaleText, scaleSub, scaleNum < 0.99 ? 'is-accent' : ''));
      refs.fsKvGrid.appendChild(makeKv('顿帧剩余', hitStopText, fs.hitStopActive ? 'HitStop 冻结中' : '无顿帧', fs.hitStopActive ? 'is-gold' : ''));
      refs.fsKvGrid.appendChild(makeKv('估算帧率 / 状态', fpsText, fs.running === false ? 'idle / paused' : 'running'));

      if (fs.tasks.length > 0) {
        var tbl = el('table', { className: 'dc-table' });
        tbl.appendChild(el('thead', {}, [
          el('tr', {}, [
            el('th', { text: '任务 ID' }),
            el('th', { text: '优先级' }),
            el('th', { text: '时钟通道' }),
            el('th', { text: '运行状态' })
          ])
        ]));
        var tbody = el('tbody');
        for (var i = 0; i < fs.tasks.length; i++) {
          var t = fs.tasks[i];
          var tid = typeof t === 'string' ? t : (t.id || t.name || ('task#' + i));
          var prioVal = typeof t === 'object' && t && t.priority !== undefined ? t.priority : (t && t.group ? t.group : '0');
          var chanMode = typeof t === 'object' && t
            ? (t.channel || (t.unscaled || t.ignoreTimeScale ? 'real' : 'world'))
            : 'world';
          var note = typeof t === 'object' && t
            ? (t.paused ? 'paused' : (t.state || 'active'))
            : 'active';
          tbody.appendChild(el('tr', {}, [
            el('td', { className: 'dc-mono', text: String(tid) }),
            el('td', { className: 'dc-mono', text: String(prioVal) }),
            el('td', { className: 'dc-mono', text: String(chanMode) }),
            el('td', { className: 'dc-mono', text: String(note) })
          ]));
        }
        tbl.appendChild(tbody);
        refs.fsTasksWrap.appendChild(tbl);
      } else {
        refs.fsTasksWrap.appendChild(el('div', { className: 'dc-empty', text: '当前无活跃帧调度任务' }));
      }
      refs.fsRawPre.textContent = safeJsonStringify(fs.raw, 2);
    } else {
      refs.fsKvGrid.appendChild(makeKv('FrameScheduler', '未检测到', 'window.FrameScheduler 不存在'));
      refs.fsKvGrid.appendChild(makeKv('综合时间倍率', '1.00×', '默认回退'));
      refs.fsKvGrid.appendChild(makeKv('顿帧剩余', '0 ms', '默认回退'));
      refs.fsKvGrid.appendChild(makeKv('活跃任务数', '0', '—'));
      refs.fsTasksWrap.appendChild(el('div', { className: 'dc-empty', text: 'FrameScheduler.getDebugInfo() 尚未注册到全局' }));
      refs.fsRawPre.textContent = 'null';
    }

    // 2. InputRouter.getStackSnapshot()
    var ir = collectInputRouterInfo();
    refs.irStatusBadge.className = 'dc-status ' + (ir.available ? 'is-ok' : 'is-warn');
    refs.irStatusBadge.textContent = ir.available
      ? ('已挂载 · ' + ir.stack.length + ' 层')
      : '未挂载（原生 F9/Esc 兜底）';

    clearNode(refs.irTableWrap);
    if (ir.available && ir.stack.length > 0) {
      var irTbl = el('table', { className: 'dc-table' });
      irTbl.appendChild(el('thead', {}, [
        el('tr', {}, [
          el('th', { text: '栈序' }),
          el('th', { text: '层 ID' }),
          el('th', { text: '优先级' }),
          el('th', { text: '活跃 / 编辑框策略' })
        ])
      ]));
      var irBody = el('tbody');
      for (var j = 0; j < ir.stack.length; j++) {
        var layer = ir.stack[j];
        var lid = typeof layer === 'string' ? layer : (layer.id || layer.name || ('layer#' + j));
        var prio = typeof layer === 'object' && layer
          ? (layer.layer || layer.priorityName || resolvePriorityLabel(layer.priority))
          : '—';
        var stateLabel = 'active';
        if (typeof layer === 'object' && layer) {
          var actStr = layer.active === false ? 'inactive' : 'active';
          var flags = [];
          if (layer.allowEditable) flags.push('editable');
          if (layer.allowEscapeInEditable) flags.push('esc-in-edit');
          stateLabel = flags.length ? (actStr + ' · ' + flags.join('/')) : actStr;
        }
        var isTop = lid === ROUTER_LAYER_ID || (j === 0 && layer && layer.active !== false);
        irBody.appendChild(el('tr', { className: isTop ? 'is-top-layer' : '' }, [
          el('td', { className: 'dc-mono', text: '#' + (j + 1) }),
          el('td', { className: 'dc-mono', text: String(lid) }),
          el('td', { className: 'dc-mono', text: String(prio) }),
          el('td', { className: 'dc-mono', text: String(stateLabel) })
        ]));
      }
      irTbl.appendChild(irBody);
      refs.irTableWrap.appendChild(irTbl);
      refs.irRawPre.textContent = safeJsonStringify(ir.raw, 2);
    } else if (ir.available) {
      refs.irTableWrap.appendChild(el('div', { className: 'dc-empty', text: 'InputRouter 当前焦点栈为空' }));
      refs.irRawPre.textContent = safeJsonStringify(ir.raw, 2);
    } else {
      refs.irTableWrap.appendChild(el('div', { className: 'dc-empty', text: 'InputRouter.getStackSnapshot() 未挂载；调试台当前通过捕获态 F9 / Esc 监听接管焦点' }));
      refs.irRawPre.textContent = 'null';
    }

    // 3. SpriteLoader.getStatus()
    var sl = collectSpriteLoaderInfo();
    refs.slStatusBadge.className = 'dc-status ' + (sl.available ? 'is-ok' : 'is-muted');
    refs.slStatusBadge.textContent = sl.available
      ? ('已挂载 · ' + sl.loaded + '/' + sl.total)
      : ('PIXEL_SPRITE_BANK 回退 · ' + sl.bankCount + ' 套');

    clearNode(refs.slKvGrid);
    refs.slKvGrid.appendChild(makeKv('已加载骨骼', String(sl.loaded), 'PIXEL_SPRITE_BANK: ' + sl.bankCount, 'is-accent'));
    refs.slKvGrid.appendChild(makeKv('总骨骼配额', String(sl.total), '标准 22 套像素骨骼'));
    refs.slKvGrid.appendChild(makeKv('加载中', String(sl.loading), sl.loading > 0 ? '按需异步拉取中' : '队列空闲'));
    refs.slKvGrid.appendChild(makeKv('加载失败', String(sl.failed), sl.failed > 0 ? '请检查骨骼脚本路径' : '零错误'));

    refs.slProgressText.textContent = sl.pct + '% (' + sl.loaded + ' / ' + sl.total + ')';
    refs.slProgressFill.style.width = sl.pct + '%';

    clearNode(refs.slSpriteTags);
    var shownLoaded = sl.loadedIds.slice(0, 32);
    for (var s = 0; s < shownLoaded.length; s++) {
      refs.slSpriteTags.appendChild(el('span', { className: 'dc-sprite-tag is-loaded', text: String(shownLoaded[s]) }));
    }
    for (var f = 0; f < sl.failedIds.length; f++) {
      refs.slSpriteTags.appendChild(el('span', { className: 'dc-sprite-tag is-failed', text: 'ERR:' + String(sl.failedIds[f]) }));
    }
    if (shownLoaded.length === 0 && sl.failedIds.length === 0) {
      refs.slSpriteTags.appendChild(el('div', { className: 'dc-empty', text: '当前尚未加载任何战斗像素骨骼（进入战斗或按需预加载后显示）' }));
    }

    // 4. 演武关卡列表
    populateStageOptions(!!forceDropdown);
  }

  function renderStorageTab() {
    var refs = consoleState.refs;
    var diag = collectStorageDiagnostics();

    refs.stStatusBadge.className = 'dc-status ' + (diag.available ? 'is-ok' : 'is-muted');
    refs.stStatusBadge.textContent = diag.available
      ? ('StorageAdapter · ' + diag.runtime.toUpperCase())
      : ('localStorage 直扫 · ' + diag.runtime.toUpperCase());

    clearNode(refs.stKvGrid);
    var keySub = diag.primaryCount !== null
      ? ('主键 ' + diag.primaryCount + ' · 备份键 ' + (diag.backupCount || 0))
      : '受管前缀白名单内键值';
    refs.stKvGrid.appendChild(makeKv('受管键数量', String(diag.keyCount), keySub, 'is-accent'));
    refs.stKvGrid.appendChild(makeKv('总占用体积', formatBytes(diag.totalBytes), diag.available ? 'UTF-8 字节口径' : 'UTF-16 估算口径'));
    refs.stKvGrid.appendChild(makeKv('备份与持久化状态', String(diag.backupStatus), diag.available ? 'StorageAdapter.getDiagnostics()' : '未挂载 StorageAdapter'));

    clearNode(refs.stTableWrap);
    if (diag.items.length > 0) {
      var tbl = el('table', { className: 'dc-table' });
      tbl.appendChild(el('thead', {}, [
        el('tr', {}, [
          el('th', { text: '受管键名' }),
          el('th', { text: '域' }),
          el('th', { text: '校验 / 备份状态' }),
          el('th', { className: 'dc-num', text: '体积' })
        ])
      ]));
      var tbody = el('tbody');
      for (var i = 0; i < diag.items.length; i++) {
        var it = diag.items[i];
        var statusLabel = it.statusText
          ? it.statusText
          : (it.validJson === true ? 'JSON OK' : (it.validJson === false ? 'JSON 异常' : '标量/文本'));
        tbody.appendChild(el('tr', {}, [
          el('td', { className: 'dc-mono', text: it.key }),
          el('td', { className: 'dc-mono', text: it.prefix }),
          el('td', { className: 'dc-mono', text: statusLabel }),
          el('td', { className: 'dc-num', text: formatBytes(it.bytes) })
        ]));
      }
      tbl.appendChild(tbody);
      refs.stTableWrap.appendChild(tbl);
    } else {
      refs.stTableWrap.appendChild(el('div', { className: 'dc-empty', text: '当前无任何受管前缀存档键写入 localStorage' }));
    }

    refs.stRawPre.textContent = diag.available
      ? safeJsonStringify(diag.raw, 2)
      : safeJsonStringify({ fallback: true, keyCount: diag.keyCount, totalBytes: diag.totalBytes, runtime: diag.runtime }, 2);
  }

  function renderActiveTab(forceDropdown) {
    if (!consoleState.refs) return;
    if (consoleState.activeTab === 'state') {
      renderStateTab(forceDropdown);
    } else if (consoleState.activeTab === 'runtime') {
      renderRuntimeTab(forceDropdown);
    } else if (consoleState.activeTab === 'storage') {
      renderStorageTab();
    }
  }

  function renderAll(forceDropdown) {
    if (!consoleState.refs) return;
    renderStateTab(forceDropdown);
    renderRuntimeTab(forceDropdown);
    renderStorageTab();
  }

  function syncAutoRefreshTimer() {
    if (consoleState.refreshTimer) {
      clearInterval(consoleState.refreshTimer);
      consoleState.refreshTimer = null;
    }
    if (consoleState.open && consoleState.autoRefresh) {
      consoleState.refreshTimer = setInterval(function () {
        if (!consoleState.open) return;
        renderActiveTab(false);
      }, AUTO_REFRESH_MS);
    }
  }

  /* ==================== 9. 公开 API：open / close / toggle / isOpen ==================== */

  function open(tabId) {
    if (!document.body) return false;
    var overlay = ensureConsoleDOM();
    if (tabId && consoleState.refs && consoleState.refs.panels[tabId]) {
      consoleState.activeTab = tabId;
    }
    if (!consoleState.open) {
      consoleState.open = true;
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      mountInputRouterLayer();
      syncAutoRefreshTimer();
    }
    switchTab(consoleState.activeTab);
    renderAll(true);
    setFooterStatus('调试台已展开');
    return true;
  }

  function close() {
    if (!consoleState.open) return false;
    consoleState.open = false;
    if (consoleState.overlayEl) {
      consoleState.overlayEl.classList.remove('is-open');
      consoleState.overlayEl.setAttribute('aria-hidden', 'true');
    }
    if (consoleState.refreshTimer) {
      clearInterval(consoleState.refreshTimer);
      consoleState.refreshTimer = null;
    }
    unmountInputRouterLayer();
    // 若 Tooltip 正停留在调试台内按钮上，立即隐藏
    try {
      var shellEnv = root.IndieDesktop || root.DesktopShell;
      if (shellEnv && typeof shellEnv.hideTooltip === 'function') {
        shellEnv.hideTooltip();
      }
    } catch (e) {}
    return true;
  }

  function toggle() {
    return consoleState.open ? close() : open();
  }

  function isOpen() {
    return !!consoleState.open;
  }

  /* ==================== 10. 启动挂载（仅开发态执行到此） ==================== */

  window.addEventListener('keydown', onGlobalKeyDown, true);

  root.DevConsole = {
    open: open,
    close: close,
    toggle: toggle,
    isOpen: isOpen
  };
})(typeof window !== 'undefined' ? window : globalThis);
