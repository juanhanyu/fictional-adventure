#!/usr/bin/env node
/* 成长模拟器：校准 js/growth-system.js 参数。
 * 用法：node tools/growth_sim.js [--json]
 * 目标：偷懒≈70% / 正常≈100% / 极限≈135%（战斗属性相对原著曲线，软目标非硬上下限） */
'use strict';
const G = require('../js/growth-system.js');

const STRATS = {
  idle:     { label: '几乎不训练', share: 0.0, tier: 'small', focus: null, battle: 0 },
  light:    { label: '偶尔训练',   share: 0.35, tier: 'small', focus: null, battle: 0 },
  normal:   { label: '正常游玩',   share: 0.65, tier: 'medium', focus: null, battle: 0 },
  max:      { label: '极限均衡',   share: 1.0, tier: 'large', focus: null, battle: 0.25 },
  focus:    { label: '极限专精魔力', share: 1.0, tier: 'large', focus: 'mana', battle: 0.25 },
};
const ACTS = {
  body:  { id: 'train_body', dims: { body: 1 } },
  mind:  { id: 'study', dims: { mind: 1, mana: 0.15 }, learn: true },
  mana:  { id: 'meditate', dims: { mana: 1 } },
  charm: { id: 'etiquette', dims: { charm: 1 } },
};

function newState() {
  const st = { ageY: 0, ageD: 0, year: 0, season: 3, lv: 1, exp: 0, next: 100, tier: 0,
    stats: { body: 5, mind: 15, mana: 10, charm: 12 }, leisure: 75, hp: 8, mp: 12 };
  G.recompute(st);
  return st;
}

function run(stratKey, checkpoints) {
  const sg = STRATS[stratKey];
  const st = newState();
  const rows = [];
  let rot = 0;
  for (let q = 0; q < 18 * 4; q++) {
    const age = q / 4;
    st.ageY = Math.floor(age); st.ageD = Math.round((age - st.ageY) * 365);
    st.year = Math.floor(q / 4); st.season = q % 4;
    // 季度自然成长
    G.applyDims(st, G.naturalSeasonGains(st));
    // 季度历练经验（偏离系数）
    G.gainExp(st, G.seasonExpGrant(st));
    if (sg.battle) G.gainExp(st, G.seasonExpGrant(st) * sg.battle);
    G.tryBreakthrough(st);
    // 训练
    if (age >= 1) {
      let budget = Math.floor(G.staminaMax(age) * sg.share + 1e-9);
      st.leisure = Math.min(100, st.leisure + 8); // 换季喘口气
      while (budget > 0) {
        const tier = G.P.tiers[sg.tier];
        const t = budget >= tier.st ? sg.tier : 'small';
        const key = sg.focus || ['mana', 'body', 'mind', 'charm'][rot++ % 4];
        if (st.leisure < 50 && sg.share >= 1) st.leisure = Math.min(100, st.leisure + 18); // 极限玩家会用茶歇维持心情
        G.doTraining(st, Object.assign({}, ACTS[key], { tier: t }));
        st.leisure = Math.max(0, Math.min(100, st.leisure + G.P.tiers[t].leisure));
        budget -= G.P.tiers[t].st;
      }
    }
    const aEnd = (q + 1) / 4;
    if (checkpoints.includes(aEnd)) {
      st.ageY = Math.floor(aEnd); st.ageD = Math.round((aEnd - st.ageY) * 365);
      G.recompute(st);
      const r = { age: aEnd, lv: st.lv, tier: G.TIER_NAMES[st.tier], canonLv: G.canonLevel(aEnd).toFixed(1) };
      let sum = 0;
      G.COMBAT_KEYS.forEach(k => { const v = st[k] / Math.max(1, G.canon(k, aEnd)); r[k] = Math.round(v * 100); sum += v; });
      r.avg = Math.round(sum / 6 * 100);
      G.DIM_KEYS.forEach(k => { r['d_' + k] = Math.round(st.stats[k]); });
      rows.push(r);
    }
  }
  return rows;
}

const CP = [4, 6, 8, 10, 12, 15, 18];
const out = {};
for (const k of Object.keys(STRATS)) out[k] = run(k, CP);
if (process.argv.includes('--json')) { console.log(JSON.stringify(out, null, 1)); process.exit(0); }
for (const k of Object.keys(STRATS)) {
  console.log(`\n== ${STRATS[k].label} (${k}) ==`);
  console.log('age  lv(canon) 阶  | mhp mmp atk mag pdef mdef | avg% | 体 心 魔 魅');
  for (const r of out[k]) {
    console.log(`${String(r.age).padEnd(4)} ${String(r.lv).padStart(2)}(${r.canonLv.padStart(4)}) ${r.tier} | ${[r.mhp, r.mmp, r.atk, r.mag, r.pdef, r.mdef].map(v => String(v).padStart(3)).join(' ')} | ${String(r.avg).padStart(4)} | ${r.d_body} ${r.d_mind} ${r.d_mana} ${r.d_charm}`);
  }
}
console.log('\n原著四维参考 @15:', G.DIM_KEYS.map(k => Math.round(G.canon(k, 15))).join(' '), ' @18:', G.DIM_KEYS.map(k => Math.round(G.canon(k, 18))).join(' '));
