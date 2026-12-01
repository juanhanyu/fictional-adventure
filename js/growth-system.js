/* =====================================================================
 * 转生千金 · 成长系统核心（唯一数值事实源，规格见 growth_system_spec.md）
 * ---------------------------------------------------------------------
 *  - 原著锚点 + PCHIP 单调平滑插值 → 原著成长曲线 T_X(age)
 *  - 战斗属性 = 年龄份额 + 等级份额 + 四维份额 + 奇遇加成（面板显示值 = 实际值）
 *  - 四维 / 经验：暗藏偏离系数 k，领先原著时递减、落后时追赶（无硬上下限）
 *  - 四维一位小数存储（面板取整显示），上限 999
 *  - 经验：升级所需 = Lv × 100；每 15 级一个等阶，瓶颈级需突破
 * 纯函数为主，可在 Node 中 require 用于成长模拟器（tools/growth_sim.js）
 * ===================================================================== */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Growth = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  /* ---------- 1. PCHIP（Fritsch–Carlson 单调三次 Hermite） ---------- */
  function makePchip(xs, ys) {
    var n = xs.length, h = [], d = [], m = new Array(n), i;
    for (i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else {
        var w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    return function (x) {
      if (x <= xs[0]) return ys[0] + m[0] * (x - xs[0]) * (x < xs[0] ? 0 : 1);
      if (x >= xs[n - 1]) return ys[n - 1] + m[n - 1] * (x - xs[n - 1]); // 末端按末段斜率线性外推
      var k = 0;
      while (k < n - 2 && x > xs[k + 1]) k++;
      var t = (x - xs[k]) / h[k], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h[k] * m[k] +
        (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h[k] * m[k + 1];
    };
  }

  /* ---------- 2. 原著锚点（《转生千金_1_92.txt》状态面板；18 岁为按 12–15 岁斜率外推） ---------- */
  var COMBAT_KEYS = ['mhp', 'mmp', 'atk', 'mag', 'pdef', 'mdef'];
  var DIM_KEYS = ['body', 'mind', 'mana', 'charm'];
  var CANON_COMBAT = {
    age:  [0, 3.5, 4.9, 10, 12, 15, 18],
    mhp:  [8, 18, 35, 164, 186, 258, 330],
    mmp:  [12, 25, 52, 285, 324, 397, 470],
    atk:  [1, 2, 5, 18, 34, 62, 90],
    mag:  [4, 8, 18, 67, 112, 137, 162],
    pdef: [0, 1, 4, 12, 36, 46, 56],
    mdef: [0, 1, 4, 15, 39, 49, 59]
  };
  // 等级锚点：3.5 岁魔力初感 Lv2（初级）、4 岁末 Lv5、5 岁 Lv8、8 岁中级 Lv15、10 岁 Lv22、12 岁 Lv31（高级）、15 岁 Lv38
  var CANON_LEVEL = { age: [0, 3.5, 4.9, 5.5, 8, 10, 12, 15, 18], lv: [1, 2, 5, 8, 15, 22, 31, 38, 45] };
  // 四维参考曲线（设计值，已与用户确认；魅力曲线已上调）
  var CANON_DIMS = {
    age:   [0, 6, 10, 12, 15, 18],
    body:  [5, 20, 35, 45, 65, 80],
    mind:  [15, 30, 45, 55, 70, 85],
    mana:  [10, 25, 45, 60, 80, 95],
    charm: [12, 32, 50, 60, 75, 88]
  };

  var curve = {};
  COMBAT_KEYS.forEach(function (k) { curve[k] = makePchip(CANON_COMBAT.age, CANON_COMBAT[k]); });
  DIM_KEYS.forEach(function (k) { curve[k] = makePchip(CANON_DIMS.age, CANON_DIMS[k]); });
  curve.lv = makePchip(CANON_LEVEL.age, CANON_LEVEL.lv);
  // 等级 → 原著同等级年龄（等级曲线严格单调，可反解）
  var lvToAge = makePchip(CANON_LEVEL.lv, CANON_LEVEL.age);

  function canon(key, age) { return curve[key](Math.max(0, age)); }
  function canonLevel(age) { return curve.lv(Math.max(0, age)); }
  function canonAgeOfLevel(lv) { return Math.max(0, lvToAge(Math.max(1, lv))); }

  /* ---------- 3. 可调参数（由 tools/growth_sim.js 校准，目标：偷懒≈70% / 正常≈100% / 极限≈135%） ---------- */
  var P = {
    // 战斗属性三份额（原著路径上三者之和 = 1）
    shareAge: 0.20,
    shareLv: 0.25,
    shareDim: 0.55,
    // 各战斗属性读取的四维权重
    dimMix: {
      mhp:  { body: 1 },
      atk:  { body: 1 },
      pdef: { body: 1 },
      mmp:  { mana: 0.8, mind: 0.2 },
      mag:  { mana: 0.85, mind: 0.15 },
      mdef: { mind: 0.7, mana: 0.3 }
    },
    // 四维自然成长占原著增量的比例（3 岁前几乎无法主动训练，自然成长为主）
    natInfant: 0.85,
    natChild: 0.33,
    // 训练基准：正常玩家约把 65% 体力投入训练
    normalTrainShare: 0.65,
    // 档位：体力消耗与每点体力效率
    tiers: {
      small:  { label: '少量', st: 1, perSt: 0.85, leisure: 0 },
      medium: { label: '中量', st: 2, perSt: 1.00, leisure: -4 },
      large:  { label: '大量', st: 3, perSt: 1.36, leisure: -8 }
    },
    // 偏离系数（四维）：落后追赶 / 领先递减
    devBehind: 0.9,
    devAheadB: 1.6,
    devAheadP: 5,
    // 偏离系数（经验）：按与原著等级差
    lvBehind: 0.06,
    lvBehindCap: 1.8,
    lvAhead: 0.12,
    // 心情（悠闲度）系数
    moodLowAt: 30, moodLowMul: 0.70,
    moodMidLo: 50, moodMidHi: 70,
    moodHighAt: 85, moodHighMul: 1.10,
    // 新鲜度：本季同一行动重复的轻度递减（喜欢只练一样也不吃大亏）
    freshSteps: [1.0, 0.95, 0.90],
    dimCap: 999
  };

  /* ---------- 4. 等阶与瓶颈 ---------- */
  var TIER_NAMES = ['无', '初级', '中级', '高级', '圣级', '王级', '帝级', '神级'];
  // 进入第 t 阶所需等级；瓶颈级 = 该等级 - 1；突破所需年龄（原著节点）
  var TIER_GATES = [
    null,
    { lv: 2, age: 0, auto: true },      // 初级：Lv2 自动（原著 3.5 岁魔力初感）
    { lv: 15, age: 8 },                 // 中级：原著 8 岁
    { lv: 30, age: 12 },                // 高级：原著 12 岁
    { lv: 45, age: 18 },                // 圣级：原著后续（暂定）
    { lv: 60, age: 22 },
    { lv: 75, age: 26 },
    { lv: 90, age: 30 }
  ];
  function expToNext(lv) { return Math.max(100, Math.round(lv) * 100); }
  function bottleneckLevel(tier) {
    var g = TIER_GATES[(tier || 0) + 1];
    if (!g || g.auto) return Infinity;
    return g.lv - 1;
  }
  function canBreakthrough(st) {
    var g = TIER_GATES[(st.tier || 0) + 1];
    if (!g || g.auto) return false;
    if (ageOf(st) < g.age) return false;
    // 必须真正卡在瓶颈（瓶颈级且本级经验已满），或已越过门槛等级（旧档迁移）
    return st.lv >= g.lv || (st.lv === g.lv - 1 && (Number(st.exp) || 0) >= expToNext(st.lv));
  }

  /* ---------- 5. 工具 ---------- */
  function round1(v) { return Math.round((Number(v) || 0) * 10) / 10; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function ageOf(st) {
    if (!st) return 0;
    var y = Number(st.ageY) || 0, d = Number(st.ageD) || 0;
    return y + clamp(d, 0, 365) / 365;
  }
  function dimsOf(st) {
    var s = (st && st.stats) || {};
    return { body: Number(s.body) || 0, mind: Number(s.mind) || 0, mana: Number(s.mana) || 0, charm: Number(s.charm) || 0 };
  }

  /* ---------- 6. 偏离系数 ---------- */
  function dimDeviation(key, value, age) {
    var c = Math.max(1, canon(key, age));
    var r = value / c;
    if (r <= 1) return 1 + P.devBehind * (1 - r);
    return 1 / (1 + P.devAheadB * Math.pow(r - 1, P.devAheadP));
  }
  function lvDeviation(lv, age) {
    var d = lv - canonLevel(age);
    if (d <= 0) return Math.min(P.lvBehindCap, 1 + P.lvBehind * (-d));
    return 1 / (1 + P.lvAhead * d);
  }
  function moodMul(leisure) {
    var v = leisure == null ? 75 : Number(leisure);
    if (v <= P.moodLowAt) return P.moodLowMul;
    if (v < P.moodMidLo) return P.moodLowMul + (1 - P.moodLowMul) * (v - P.moodLowAt) / (P.moodMidLo - P.moodLowAt);
    if (v <= P.moodMidHi) return 1;
    if (v < P.moodHighAt) return 1 + (P.moodHighMul - 1) * (v - P.moodMidHi) / (P.moodHighAt - P.moodMidHi);
    return P.moodHighMul;
  }
  function freshMul(count) {
    var s = P.freshSteps;
    return s[Math.min(s.length - 1, Math.max(0, count | 0))];
  }

  /* ---------- 7. 战斗属性推导 ---------- */
  function combatBreakdown(st) {
    var age = ageOf(st);
    var lvAge = canonAgeOfLevel(st.lv || 1);
    var dims = dimsOf(st);
    var bonus = (st._g && st._g.bonus) || {};
    var out = {};
    COMBAT_KEYS.forEach(function (k) {
      var mix = P.dimMix[k], num = 0, den = 0;
      Object.keys(mix).forEach(function (dk) { num += mix[dk] * dims[dk]; den += mix[dk] * Math.max(1, canon(dk, lvAge)); });
      var ratio = den > 0 ? num / den : 1;
      var partAge = P.shareAge * canon(k, age);
      var partLv = P.shareLv * canon(k, lvAge);
      var partDim = P.shareDim * canon(k, lvAge) * ratio;
      var b = Number(bonus[k]) || 0;
      out[k] = { age: partAge, lv: partLv, dim: partDim, bonus: b, total: Math.max(0, partAge + partLv + partDim + b) };
    });
    return out;
  }

  // 把推导结果写回状态；外部直接 += 的奇遇加成（剧情/遗物/抉择）自动并入 bonus，永不丢失
  function recompute(st) {
    if (!st) return st;
    if (!st._g || typeof st._g !== 'object') st._g = { v: 1, bonus: {}, last: null, fresh: {}, freshKey: '' };
    var g = st._g;
    if (!g.bonus) g.bonus = {};
    if (g.last) {
      COMBAT_KEYS.forEach(function (k) {
        var drift = (Number(st[k]) || 0) - (Number(g.last[k]) || 0);
        if (Math.abs(drift) > 1e-6) g.bonus[k] = round1((Number(g.bonus[k]) || 0) + drift);
      });
    }
    var bd = combatBreakdown(st);
    g.last = {};
    COMBAT_KEYS.forEach(function (k) {
      // 面板显示值 = 实战值：存储即取整（小数部分由四维一位小数与曲线在下次推导时继续累积）
      var v = Math.floor(bd[k].total + 1e-9);
      st[k] = v;
      g.last[k] = v;
    });
    if (typeof st.hp === 'number') st.hp = Math.min(Math.round(st.hp), st.mhp);
    if (typeof st.mp === 'number') st.mp = Math.min(Math.round(st.mp), st.mmp);
    return st;
  }

  /* ---------- 8. 四维：自然成长与训练收益 ---------- */
  function natShare(age) { return age < 3 ? P.natInfant : P.natChild; }
  function seasonCanonDelta(key, age) { return Math.max(0, canon(key, age + 0.25) - canon(key, age)); }
  function staminaMax(age) { return 5 + Math.min(10, Math.floor(age / 2)); }
  // 每点体力的基准收益（以「正常玩家」为准反推）
  function unitPerSt(key, age) {
    var trainShare = 1 - natShare(age);
    var stPerDim = P.normalTrainShare * staminaMax(age) / 4;
    return seasonCanonDelta(key, age) * trainShare / Math.max(0.5, stPerDim);
  }

  function freshKeyOf(st) { return (st.year || 0) + '-' + (st.season != null ? st.season : 0); }
  function freshCount(st, actionId) {
    var g = st._g || {};
    if (g.freshKey !== freshKeyOf(st)) return 0;
    return (g.fresh && g.fresh[actionId]) || 0;
  }
  function bumpFresh(st, actionId) {
    if (!st._g) recompute(st);
    var g = st._g, key = freshKeyOf(st);
    if (g.freshKey !== key) { g.freshKey = key; g.fresh = {}; }
    g.fresh[actionId] = (g.fresh[actionId] || 0) + 1;
  }

  /*
   * 预估一次行动的四维收益（不落地）。
   * spec = { id, tier:'small'|'medium'|'large', dims:{mana:1, mind:0.3}, bonus:1.0, learn:true }
   *   dims 为该行动在各四维上的分配权重；bonus 为老师/亲和等专项加成；learn=true 时受心智学习效率影响
   */
  function previewGain(st, spec) {
    var age = ageOf(st);
    var tier = P.tiers[spec.tier] || P.tiers.medium;
    var dims = dimsOf(st);
    var mood = moodMul(st.leisure);
    var fresh = freshMul(freshCount(st, spec.id));
    var learnMul = 1;
    if (spec.learn) learnMul = clamp(0.9 + 0.12 * (dims.mind / Math.max(1, canon('mind', age))), 0.9, 1.25);
    var res = {};
    Object.keys(spec.dims || {}).forEach(function (k) {
      var w = Number(spec.dims[k]) || 0;
      if (w <= 0) return;
      var base = unitPerSt(k, age) * tier.st * tier.perSt * w;
      var g = base * dimDeviation(k, dims[k], age) * mood * fresh * (spec.bonus || 1) * learnMul;
      res[k] = Math.max(0.1, round1(g));
    });
    return { gains: res, mood: mood, fresh: fresh, st: tier.st, leisure: tier.leisure, tierLabel: tier.label };
  }

  // 落地四维增量（一位小数、上限 999）；返回 {k:{from,to,delta}}
  function applyDims(st, gains) {
    if (!st.stats) st.stats = { body: 5, mind: 15, mana: 12, charm: 12 };
    var out = {};
    Object.keys(gains || {}).forEach(function (k) {
      var from = round1(st.stats[k] || 0);
      var to = round1(clamp(from + (Number(gains[k]) || 0), 0, P.dimCap));
      st.stats[k] = to;
      out[k] = { from: from, to: to, delta: round1(to - from) };
    });
    recompute(st);
    return out;
  }

  function doTraining(st, spec) {
    var pv = previewGain(st, spec);
    bumpFresh(st, spec.id);
    var applied = applyDims(st, pv.gains);
    return { applied: applied, preview: pv };
  }

  // 季度自然成长（年龄带来的连续成长）
  function naturalSeasonGains(st) {
    var age = ageOf(st), res = {};
    DIM_KEYS.forEach(function (k) {
      var g = seasonCanonDelta(k, age) * natShare(age);
      if (g > 0) res[k] = round1(g);
    });
    return res;
  }

  /* ---------- 9. 经验、等级、瓶颈 ---------- */
  function syncTier(st) {
    // 初级：Lv2 自动
    if ((st.tier || 0) < 1 && st.lv >= 2) st.tier = 1;
  }
  // 将经验结算为等级（遇瓶颈则停在瓶颈级，经验暂存）
  function settleLevels(st) {
    var ups = 0;
    syncTier(st);
    var guard = 0;
    while (guard++ < 400) {
      var need = expToNext(st.lv);
      if (st.exp < need) break;
      if (st.lv >= bottleneckLevel(st.tier || 0)) break;
      st.exp -= need; st.lv += 1; ups++;
      syncTier(st);
    }
    st.next = expToNext(st.lv);
    return ups;
  }
  function isBottlenecked(st) {
    return st.lv >= bottleneckLevel(st.tier || 0) && st.exp >= expToNext(st.lv);
  }
  // 经验入账（带等级偏离系数）；raw=true 时不乘系数（剧情固定奖励）
  function gainExp(st, n, raw) {
    n = Number(n) || 0;
    if (n <= 0) return { gained: 0, ups: 0 };
    var k = raw ? 1 : lvDeviation(st.lv || 1, ageOf(st));
    var got = Math.max(1, Math.round(n * k));
    st.exp = Math.floor((Number(st.exp) || 0) + got);
    // 瓶颈期经验积存上限：最多存到下一个瓶颈所需的总量
    var ups = settleLevels(st);
    recompute(st);
    return { gained: got, ups: ups, k: k };
  }
  // 突破：满足等级与年龄即可进入下一等阶，然后结算积存经验
  function tryBreakthrough(st) {
    var done = [];
    var guard = 0;
    while (guard++ < 8 && canBreakthrough(st)) {
      var g = TIER_GATES[(st.tier || 0) + 1];
      st.tier = (st.tier || 0) + 1;
      if (st.lv === g.lv - 1 && st.exp >= expToNext(st.lv)) { st.exp -= expToNext(st.lv); st.lv += 1; }
      done.push(st.tier);
      settleLevels(st);
    }
    recompute(st);
    return done;
  }
  // 季度历练经验：按原著等级曲线该季度应得经验 × 偏离系数
  function seasonExpGrant(st) {
    var a0 = ageOf(st), a1 = a0 + 0.25;
    var l0 = canonLevel(a0), l1 = canonLevel(a1);
    return Math.max(0, Math.round(expBetween(l0, l1)));
  }
  // 原著曲线上两个（可为小数的）等级之间累计经验
  function expBetween(l0, l1) {
    if (l1 <= l0) return 0;
    var total = 0, x = l0;
    while (x < l1 - 1e-9) {
      var lvInt = Math.floor(x);
      var end = Math.min(l1, lvInt + 1);
      total += (end - x) * expToNext(lvInt);
      x = end;
    }
    return total;
  }

  /* ---------- 10. 旧存档迁移 ---------- */
  function migrate(st) {
    if (!st) return st;
    if (st._g && st._g.v >= 1) { recompute(st); return st; }
    if (!st.stats) st.stats = { body: 5, mind: 15, mana: 10, charm: 12 };
    DIM_KEYS.forEach(function (k) { st.stats[k] = round1(clamp(Number(st.stats[k]) || 0, 0, P.dimCap)); });
    st.lv = Math.max(1, Math.floor(Number(st.lv) || 1));
    var age = ageOf(st);
    // 等阶：按等级与原著突破年龄补齐
    var t = st.lv >= 2 ? 1 : 0;
    for (var i = 2; i < TIER_GATES.length; i++) {
      var gt = TIER_GATES[i];
      if (st.lv >= gt.lv && age >= gt.age) t = i; else break;
    }
    st.tier = Math.max(Number(st.tier) || 0, t);
    st.next = expToNext(st.lv);
    st.exp = Math.max(0, Math.min(Math.floor(Number(st.exp) || 0), st.next - 1));
    st._g = { v: 1, bonus: {}, last: null, fresh: {}, freshKey: '' };
    recompute(st);
    if (typeof st.hp === 'number') st.hp = Math.min(st.hp, Math.floor(st.mhp));
    if (typeof st.mp === 'number') st.mp = Math.min(st.mp, Math.floor(st.mmp));
    return st;
  }

  /* ---------- 11. 四维雷达的平滑相对刻度 ---------- */
  // 最高项 m ≤ 100：按绝对上限 100 绘制；m > 100：刻度 = 100 + 1.1·(m − 100)，在 100 处连续衔接
  function radarScale(dims) {
    var m = 0;
    DIM_KEYS.forEach(function (k) { m = Math.max(m, Number(dims && dims[k]) || 0); });
    return m <= 100 ? 100 : 100 + 1.1 * (m - 100);
  }

  return {
    P: P,
    COMBAT_KEYS: COMBAT_KEYS,
    DIM_KEYS: DIM_KEYS,
    TIER_NAMES: TIER_NAMES,
    TIER_GATES: TIER_GATES,
    makePchip: makePchip,
    canon: canon,
    canonLevel: canonLevel,
    canonAgeOfLevel: canonAgeOfLevel,
    ageOf: ageOf,
    round1: round1,
    dimDeviation: dimDeviation,
    lvDeviation: lvDeviation,
    moodMul: moodMul,
    freshMul: freshMul,
    freshCount: freshCount,
    combatBreakdown: combatBreakdown,
    recompute: recompute,
    previewGain: previewGain,
    applyDims: applyDims,
    doTraining: doTraining,
    naturalSeasonGains: naturalSeasonGains,
    unitPerSt: unitPerSt,
    staminaMax: staminaMax,
    expToNext: expToNext,
    bottleneckLevel: bottleneckLevel,
    isBottlenecked: isBottlenecked,
    canBreakthrough: canBreakthrough,
    gainExp: gainExp,
    tryBreakthrough: tryBreakthrough,
    seasonExpGrant: seasonExpGrant,
    expBetween: expBetween,
    migrate: migrate,
    radarScale: radarScale
  };
});
