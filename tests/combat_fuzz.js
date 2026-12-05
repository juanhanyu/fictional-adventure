'use strict';
/**
 * 《转生千金》V3.2 战斗系统确定性 Fuzz 压力测试 (tests/combat_fuzz.js)
 * 复用 tests/harness.js 驱动真实 CombatEngine + CombatTimingRing API：
 *   - 覆盖全部 STAGE_CONFIGS 关卡、15 招技能 × 4 档魔力增幅 (0/20/40/60%) × 4 档缩圈判定 × 格挡与结束回合
 *   - 强断言：0 未捕获异常、0 NaN/Infinity、HP/MP/Shield/AP/Locks/Crate 严格不越界、单场不死锁
 *
 * 用法：
 *   node tests/combat_fuzz.js                     # 默认 --runs=2000 --seed=20261204
 *   node tests/combat_fuzz.js --runs=300
 *   node tests/combat_fuzz.js --runs=10000 --seed=20261204
 */
const { performance } = require('node:perf_hooks');
const { win, errors } = require('./harness');

const CE = win.CombatEngine;
const CTR = win.CombatTimingRing;

const AMP_TIERS = [0, 0.20, 0.40, 0.60];
const RING_GRADES = ['BAD', 'GOOD', 'GREAT', 'PERFECT'];
const BLOCK_GRADES = ['BAD', 'GOOD', 'GREAT', 'PERFECT'];
const RELIC_POOL = [
  'ice_pebble',
  'blue_vial',
  'alice_flower_cake',
  'noelle_manuscript',
  'shell_pin',
  'belmont_schedule',
  'cross',
  'ebony_sword',
];
const STAFF_POOL = ['none', 'north_saint_staff'];
const ASSIST_POOL = ['beatrice', 'alice', 'aino', 'noelle'];

const MAX_ACTIONS_PER_TURN = 24;
const MAX_TURNS_PER_BATTLE = 80;
const MAX_FAIL_SAMPLES = 20;

function parseArgs(argv) {
  let runs = 2000;
  let seed = 20261204;
  let maxTurns = MAX_TURNS_PER_BATTLE;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--runs=')) {
      runs = Number(a.slice('--runs='.length));
    } else if (a === '--runs' && argv[i + 1]) {
      runs = Number(argv[++i]);
    } else if (a.startsWith('--seed=')) {
      seed = Number(a.slice('--seed='.length));
    } else if (a === '--seed' && argv[i + 1]) {
      seed = Number(argv[++i]);
    } else if (a.startsWith('--max-turns=')) {
      maxTurns = Number(a.slice('--max-turns='.length));
    } else if (a === '--max-turns' && argv[i + 1]) {
      maxTurns = Number(argv[++i]);
    }
  }

  if (!Number.isInteger(runs) || runs < 1) {
    throw new Error(`Invalid --runs value: ${runs}`);
  }
  if (!Number.isFinite(seed)) {
    throw new Error(`Invalid --seed value: ${seed}`);
  }
  if (!Number.isInteger(maxTurns) || maxTurns < 1) {
    throw new Error(`Invalid --max-turns value: ${maxTurns}`);
  }
  return { runs, seed: (seed >>> 0), maxTurns };
}

function createRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function canUseSkill(b, skillId) {
  const sk = CE.SKILLS[skillId];
  const p = b.player;
  if (!sk || !p.skills.includes(skillId)) return false;
  if ((p.cooldowns[skillId] || 0) > 0) return false;
  if (sk.maxUses && (p.usedMaxSkills[skillId] || 0) >= sk.maxUses) return false;
  const apCost = CE.computeSkillApCost(b, sk);
  if (b.ap < apCost) return false;
  const mpCost = CE.computeSkillMpCost(p, sk);
  if (p.mp < mpCost && !sk.allowZeroMpFallback) return false;
  return true;
}

function getAliveEnemyIndices(b) {
  const out = [];
  for (let i = 0; i < b.enemies.length; i++) {
    if (b.enemies[i] && b.enemies[i].hp > 0) out.push(i);
  }
  return out;
}

function checkBattleInvariants(b, ctx, extremes) {
  const p = b && b.player;
  if (!b || !p) return `${ctx}: battle or player missing`;

  // Player numeric finiteness and bounds
  if (!isFiniteNum(p.mhp) || p.mhp <= 0) return `${ctx}: invalid player.mhp=${p.mhp}`;
  if (!isFiniteNum(p.hp) || p.hp < 0 || p.hp > p.mhp) return `${ctx}: player.hp out of bounds (${p.hp}/${p.mhp})`;
  if (!isFiniteNum(p.mmp) || p.mmp < 0) return `${ctx}: invalid player.mmp=${p.mmp}`;
  if (!isFiniteNum(p.mp) || p.mp < 0 || p.mp > p.mmp) return `${ctx}: player.mp out of bounds (${p.mp}/${p.mmp})`;
  if (!isFiniteNum(p.shield) || p.shield < 0 || p.shield > 1e6) return `${ctx}: player.shield out of bounds (${p.shield})`;
  if (!isFiniteNum(b.ap) || b.ap < 0 || b.ap > 30) return `${ctx}: ap out of bounds (${b.ap})`;
  if (!isFiniteNum(b.turn) || b.turn < 1) return `${ctx}: invalid turn=${b.turn}`;

  if (p.shield > extremes.maxPlayerShield) {
    extremes.maxPlayerShield = p.shield;
    extremes.maxPlayerShieldStage = b.id;
  }

  // Enemies numeric finiteness and bounds
  if (!Array.isArray(b.enemies) || b.enemies.length === 0) return `${ctx}: enemies array invalid`;
  for (let i = 0; i < b.enemies.length; i++) {
    const e = b.enemies[i];
    if (!e) return `${ctx}: enemy[${i}] missing`;
    if (!isFiniteNum(e.mhp) || e.mhp <= 0) return `${ctx}: enemy[${i}].mhp invalid (${e.mhp})`;
    if (!isFiniteNum(e.hp) || e.hp < 0 || e.hp > e.mhp) return `${ctx}: enemy[${i}].hp out of bounds (${e.hp}/${e.mhp})`;
    if (!isFiniteNum(e.shield) || e.shield < 0 || e.shield > 1e6) return `${ctx}: enemy[${i}].shield out of bounds (${e.shield})`;
    if (e.mp != null) {
      if (!isFiniteNum(e.mp) || e.mp < 0) return `${ctx}: enemy[${i}].mp out of bounds (${e.mp})`;
      if (e.mmp != null && (!isFiniteNum(e.mmp) || e.mp > e.mmp)) {
        return `${ctx}: enemy[${i}].mp>${e.mmp} (${e.mp}/${e.mmp})`;
      }
    }
    if (e.locks != null && (!isFiniteNum(e.locks) || e.locks < 0)) {
      return `${ctx}: enemy[${i}].locks invalid (${e.locks})`;
    }
  }

  // Allies numeric finiteness and bounds
  if (Array.isArray(b.allies)) {
    for (let i = 0; i < b.allies.length; i++) {
      const a = b.allies[i];
      if (!a) continue;
      if (typeof a.hp === 'number') {
        if (!isFiniteNum(a.hp) || a.hp < 0) return `${ctx}: ally[${i}].hp invalid (${a.hp})`;
        if (typeof a.mhp === 'number' && (!isFiniteNum(a.mhp) || a.hp > a.mhp)) {
          return `${ctx}: ally[${i}].hp>${a.mhp} (${a.hp}/${a.mhp})`;
        }
      }
    }
  }

  // Stage-specific counters
  if (b.crateHp != null) {
    if (!isFiniteNum(b.crateHp) || b.crateHp < 0) return `${ctx}: crateHp invalid (${b.crateHp})`;
    if (b.crateMax != null && (!isFiniteNum(b.crateMax) || b.crateHp > b.crateMax)) {
      return `${ctx}: crateHp>${b.crateMax} (${b.crateHp}/${b.crateMax})`;
    }
  }
  if (b.exposure != null && (!isFiniteNum(b.exposure) || b.exposure < 0)) {
    return `${ctx}: exposure invalid (${b.exposure})`;
  }
  if (b.sealProgress != null && (!isFiniteNum(b.sealProgress) || b.sealProgress < 0)) {
    return `${ctx}: sealProgress invalid (${b.sealProgress})`;
  }

  // Metrics finiteness
  if (b.metrics && typeof b.metrics === 'object') {
    for (const [k, v] of Object.entries(b.metrics)) {
      if (typeof v === 'number' && !Number.isFinite(v)) {
        return `${ctx}: metrics.${k} non-finite (${v})`;
      }
    }
  }

  return null;
}

function checkBattleStateSnapshot(b, ctx) {
  const snap = CE.getBattleState(b);
  if (!snap || !snap.player) return `${ctx}: getBattleState returned empty`;
  const checkNums = [
    ['player.hp', snap.player.hp],
    ['player.mhp', snap.player.mhp],
    ['player.mp', snap.player.mp],
    ['player.mmp', snap.player.mmp],
    ['player.shield', snap.player.shield],
    ['ap', snap.ap],
    ['turn', snap.turn],
    ['ampExtraMp', snap.ampExtraMp],
    ['ampDiscountFactor', snap.ampDiscountFactor],
  ];
  for (const [name, val] of checkNums) {
    if (val != null && !isFiniteNum(val)) {
      return `${ctx}: getBattleState.${name} non-finite (${val})`;
    }
  }
  return null;
}

function main() {
  const { runs, seed, maxTurns } = parseArgs(process.argv.slice(2));

  if (errors.length > 0) {
    console.error('Harness load errors:', errors);
    process.exit(1);
  }
  if (!CE || !CTR) {
    console.error('CombatEngine or CombatTimingRing missing on window');
    process.exit(1);
  }

  const stageIds = Object.keys(CE.STAGES || {});
  const allSkillIds = Object.keys(CE.SKILLS || {});
  if (stageIds.length === 0 || allSkillIds.length !== 15) {
    console.error(`Unexpected stages (${stageIds.length}) or skills (${allSkillIds.length})`);
    process.exit(1);
  }

  const rng = createRng(seed);
  const origWinRandom = win.Math.random;
  const origCasual = CE.isCasualMode();
  const origAssist = CE.getAssistMode();

  const stats = {
    totalRuns: runs,
    passedRuns: 0,
    failedRuns: 0,
    wins: 0,
    losses: 0,
    turnCapHits: 0,
    totalTurns: 0,
    totalActions: 0,
    totalEndTurns: 0,
    totalBlockChecks: 0,
    edgeProbes: 0,
    stageStats: Object.fromEntries(stageIds.map((id) => [id, { runs: 0, wins: 0, losses: 0, maxTurn: 0 }])),
    skillCounts: Object.fromEntries(allSkillIds.map((id) => [id, 0])),
    ampCounts: Object.fromEntries(AMP_TIERS.map((a) => [String(Math.round(a * 100)) + '%', 0])),
    ringGradeCounts: Object.fromEntries(RING_GRADES.map((g) => [g, 0])),
    blockGradeCounts: Object.fromEntries(BLOCK_GRADES.map((g) => [g, 0])),
  };

  const extremes = {
    maxSingleDmg: 0,
    maxSingleDmgInfo: '',
    maxPlayerShield: 0,
    maxPlayerShieldStage: '',
    maxTurnsObserved: 0,
    maxTurnsStage: '',
    slowestRunMs: 0,
    slowestRunInfo: '',
  };

  const failures = [];
  const startAll = performance.now();

  try {
    CE.setAssistMode('standard');

    for (let runIdx = 0; runIdx < runs; runIdx++) {
      const stageId = stageIds[runIdx % stageIds.length];
      const runSeed = (seed ^ Math.imul(runIdx + 1, 0x9e3779b1)) >>> 0;
      const battleRng = createRng(runSeed);
      win.Math.random = battleRng;

      const t0 = performance.now();
      let violation = null;
      let lastAction = 'startStage';
      let b = null;

      try {
        // Diversify loadout options cleanly
        const casualMode = rng() < 0.22;
        const startOpts = {
          headless: true,
          usePreset: true,
          fromArena: true,
          casualMode,
        };
        if (rng() < 0.30) {
          startOpts.staff = pick(rng, STAFF_POOL);
        }
        if (rng() < 0.30) {
          const relicCount = Math.floor(rng() * 4);
          const picked = [];
          for (let r = 0; r < relicCount; r++) {
            const rel = pick(rng, RELIC_POOL);
            if (!picked.includes(rel)) picked.push(rel);
          }
          startOpts.relics = picked;
        }
        if (rng() < 0.35) {
          startOpts.bondAssist = pick(rng, ASSIST_POOL);
        }

        const errBefore = errors.length;
        b = CE.startStage(stageId, startOpts);
        if (!b) {
          violation = `run#${runIdx} (${stageId}): startStage returned null`;
        } else {
          violation = checkBattleInvariants(b, `run#${runIdx}/${stageId}/init`, extremes);
        }

        let safetyTurnLoops = 0;
        while (!violation && !b.over && b.turn <= maxTurns && safetyTurnLoops < maxTurns + 5) {
          safetyTurnLoops++;
          const turnStart = b.turn;
          let actionsThisTurn = 0;

          while (!violation && !b.over && b.turn === turnStart) {
            if (actionsThisTurn >= MAX_ACTIONS_PER_TURN) {
              violation = `run#${runIdx}/${stageId}/T${b.turn}: exceeded ${MAX_ACTIONS_PER_TURN} actions in a single turn (possible infinite action loop), lastAction=${lastAction}`;
              break;
            }

            // Randomly switch amp tier (0% / 20% / 40% / 60%)
            const ampPct = pick(rng, AMP_TIERS);
            CE.setOvercastPct(ampPct, b);
            stats.ampCounts[Math.round(ampPct * 100) + '%']++;

            // Occasionally toggle Eclipse Wand if available
            if (b.player.hasEclipseWand && rng() < 0.25) {
              lastAction = 'toggleEclipseWand';
              CE.toggleEclipseWand(rng() < 0.5, b);
              violation = checkBattleInvariants(b, `run#${runIdx}/${stageId}/T${b.turn}/wand`, extremes);
              if (violation) break;
            }

            // Occasionally trigger Bond Assist if available and unused
            if (b.player.bondAssist && !b.player.bondAssistUsed && rng() < 0.22) {
              lastAction = `useBondAssist(${b.player.bondAssist})`;
              CE.useBondAssist(b);
              actionsThisTurn++;
              stats.totalActions++;
              violation = checkBattleInvariants(b, `run#${runIdx}/${stageId}/T${b.turn}/assist`, extremes);
              if (violation || b.over) break;
            }

            // Collect usable skills
            let usable = b.player.skills.filter((sid) => canUseSkill(b, sid));
            // If current high amp made all skills unaffordable, drop amp to 0% and retry
            if (usable.length === 0 && ampPct > 0) {
              CE.setOvercastPct(0, b);
              stats.ampCounts['0%']++;
              usable = b.player.skills.filter((sid) => canUseSkill(b, sid));
            }

            // Early random endTurn (10% chance) to exercise AP banking, or mandatory endTurn if nothing usable
            const earlyEnd = actionsThisTurn > 0 && rng() < 0.10;
            if (usable.length === 0 || earlyEnd) {
              break;
            }

            // On late turns (>22) bias toward offensive skills so battles resolve cleanly without pure shield stalling
            let candidatePool = usable;
            if (b.turn > 22) {
              const offensive = usable.filter((sid) => CE.SKILLS[sid] && CE.SKILLS[sid].power > 0);
              if (offensive.length > 0 && rng() < 0.80) {
                candidatePool = offensive;
              }
            }

            const skillId = pick(rng, candidatePool);
            const aliveEnemies = getAliveEnemyIndices(b);
            if (aliveEnemies.length === 0) break;
            const targetIdx = pick(rng, aliveEnemies);

            const ringGrade = pick(rng, RING_GRADES);
            const ringBonus = CTR.calcRingBonus(ringGrade, !!b.casualMode);
            if (!isFiniteNum(ringBonus)) {
              violation = `run#${runIdx}/${stageId}/T${b.turn}: non-finite ringBonus for grade=${ringGrade}`;
              break;
            }
            stats.ringGradeCounts[ringGrade]++;

            lastAction = `useSkill(${skillId}, target=${targetIdx}, amp=${Math.round(ampPct * 100)}%, ring=${ringGrade})`;
            const res = CE.useSkill(skillId, targetIdx, b, { ringBonus });
            actionsThisTurn++;
            stats.totalActions++;

            if (!res || typeof res !== 'object') {
              violation = `run#${runIdx}/${stageId}/T${b.turn}: ${lastAction} returned invalid result`;
              break;
            }
            if (res.ok) {
              stats.skillCounts[skillId] = (stats.skillCounts[skillId] || 0) + 1;
              if (res.dmg !== undefined) {
                if (!isFiniteNum(res.dmg) || res.dmg < 0) {
                  violation = `run#${runIdx}/${stageId}/T${b.turn}: ${lastAction} invalid dmg=${res.dmg}`;
                  break;
                }
                if (res.dmg > extremes.maxSingleDmg) {
                  extremes.maxSingleDmg = res.dmg;
                  extremes.maxSingleDmgInfo = `${stageId}:${skillId} (amp=${Math.round(ampPct * 100)}%, ring=${ringGrade})`;
                }
              } else if (!res.exposedFail && !res.missedByBlind && !res.defeated && !b.over) {
                violation = `run#${runIdx}/${stageId}/T${b.turn}: ${lastAction} missing dmg on normal completion`;
                break;
              }
              if (res.ringBonus != null && !isFiniteNum(res.ringBonus)) {
                violation = `run#${runIdx}/${stageId}/T${b.turn}: ${lastAction} non-finite res.ringBonus=${res.ringBonus}`;
                break;
              }
            }

            violation = checkBattleInvariants(b, `run#${runIdx}/${stageId}/T${b.turn}/${skillId}`, extremes);
            if (violation) break;
          }

          if (violation || b.over) break;

          // Edge-case probe (~3% of turns): calling an invalid/unusable skill must return ok:false without corrupting state
          if (rng() < 0.03) {
            const probeRes = CE.useSkill('non_existent_skill_fuzz', 0, b);
            stats.edgeProbes++;
            if (!probeRes || probeRes.ok !== false) {
              violation = `run#${runIdx}/${stageId}/T${b.turn}: invalid skill probe unexpectedly succeeded`;
              break;
            }
          }

          // Cross-validate block-rate contract across active enemies before enemy turn
          const pRank = Number(b.player.rank) || 2;
          for (const e of b.enemies) {
            if (!e || e.hp <= 0 || e.noBlockPrompt) continue;
            const blkGrade = pick(rng, BLOCK_GRADES);
            const eRank = Number(e.rank) || 2;
            const rateEngine = CE.computeBlockRate(pRank, eRank, blkGrade);
            const rateRing = CTR.calcBlockRate(blkGrade, pRank, eRank);
            stats.totalBlockChecks++;
            stats.blockGradeCounts[blkGrade]++;
            if (!isFiniteNum(rateEngine) || !isFiniteNum(rateRing) || rateEngine < 0 || rateEngine > 1 || Math.abs(rateEngine - rateRing) > 1e-6) {
              violation = `run#${runIdx}/${stageId}/T${b.turn}: blockRate mismatch engine=${rateEngine} ring=${rateRing} (${pRank} vs ${eRank}, ${blkGrade})`;
              break;
            }
          }
          if (violation) break;

          // Sample getBattleState snapshot integrity (every turn on first 50 runs, or 15% of turns thereafter)
          if (runIdx < 50 || rng() < 0.15) {
            violation = checkBattleStateSnapshot(b, `run#${runIdx}/${stageId}/T${b.turn}/snapshot`);
            if (violation) break;
          }

          // End turn
          lastAction = `endTurn(T${b.turn})`;
          const prevTurn = b.turn;
          CE.endTurn(b);
          stats.totalEndTurns++;

          violation = checkBattleInvariants(b, `run#${runIdx}/${stageId}/afterEndTurn(T${prevTurn})`, extremes);
          if (violation) break;

          // Anti-deadlock check: if battle is still ongoing, turn MUST advance
          if (!b.over && b.turn <= prevTurn) {
            violation = `run#${runIdx}/${stageId}: endTurn did not advance turn (${prevTurn} -> ${b.turn}) while battle not over`;
            break;
          }
        }

        if (!violation && !b.over) {
          stats.turnCapHits++;
          violation = `run#${runIdx}/${stageId}: exceeded maxTurns=${maxTurns} without terminating (hp=${b.player.hp}/${b.player.mhp}, aliveEnemies=${getAliveEnemyIndices(b).length})`;
        }

        if (!violation && errors.length > errBefore) {
          violation = `run#${runIdx}/${stageId}: uncaught harness error: ${errors.slice(errBefore).join(' | ')}`;
        }
      } catch (err) {
        violation = `run#${runIdx}/${stageId} (${lastAction}): exception: ${err && err.stack ? err.stack.split('\n')[0] : String(err)}`;
      }

      const elapsedMs = performance.now() - t0;
      const turnsUsed = b ? b.turn : 0;
      stats.totalTurns += turnsUsed;

      if (elapsedMs > extremes.slowestRunMs) {
        extremes.slowestRunMs = elapsedMs;
        extremes.slowestRunInfo = `run#${runIdx} ${stageId} (${turnsUsed} turns)`;
      }
      if (turnsUsed > extremes.maxTurnsObserved) {
        extremes.maxTurnsObserved = turnsUsed;
        extremes.maxTurnsStage = stageId;
      }

      const stStat = stats.stageStats[stageId];
      stStat.runs++;
      if (turnsUsed > stStat.maxTurn) stStat.maxTurn = turnsUsed;

      if (violation) {
        stats.failedRuns++;
        if (failures.length < MAX_FAIL_SAMPLES) {
          failures.push(violation);
        }
      } else {
        stats.passedRuns++;
        if (b && b.won) {
          stats.wins++;
          stStat.wins++;
        } else {
          stats.losses++;
          stStat.losses++;
        }
      }
    }
  } finally {
    win.Math.random = origWinRandom;
    CE.setCasualMode(origCasual);
    CE.setAssistMode(origAssist);
    CE.exitBattle(false, { silent: true });
  }

  const totalMs = performance.now() - startAll;

  // Coverage assertions (when runs >= 30, every stage, every skill, every amp tier, every ring/block grade must be exercised)
  const uncoveredSkills = runs >= 30 ? allSkillIds.filter((sid) => stats.skillCounts[sid] === 0) : [];
  const uncoveredAmps = runs >= 30 ? Object.entries(stats.ampCounts).filter(([, c]) => c === 0).map(([k]) => k) : [];
  const uncoveredRings = runs >= 30 ? Object.entries(stats.ringGradeCounts).filter(([, c]) => c === 0).map(([k]) => k) : [];
  const uncoveredBlocks = runs >= 30 ? Object.entries(stats.blockGradeCounts).filter(([, c]) => c === 0).map(([k]) => k) : [];

  const passRate = ((stats.passedRuns / stats.totalRuns) * 100).toFixed(2);
  console.log(`=== 《转生千金》CombatEngine Fuzz 压力测试 ===`);
  console.log(`参数: runs=${runs}, seed=${seed}, maxTurns=${maxTurns}`);
  console.log(`结果: ${stats.passedRuns}/${stats.totalRuns} 通过 (${passRate}%), 失败=${stats.failedRuns}, 胜=${stats.wins}, 负=${stats.losses}, 超时死锁=${stats.turnCapHits}`);
  console.log(`规模: 总回合=${stats.totalTurns}, 总玩家动作=${stats.totalActions}, 总结束回合=${stats.totalEndTurns}, 格挡校验=${stats.totalBlockChecks}, 异常入参探针=${stats.edgeProbes}`);
  console.log(`性能: 总耗时=${totalMs.toFixed(1)}ms (${(totalMs / runs).toFixed(2)}ms/场), 最慢单场=${extremes.slowestRunMs.toFixed(2)}ms [${extremes.slowestRunInfo}]`);
  console.log(`极限值: 最高单招伤害=${extremes.maxSingleDmg} [${extremes.maxSingleDmgInfo}], 最高玩家护盾=${extremes.maxPlayerShield} [${extremes.maxPlayerShieldStage}], 最长回合=${extremes.maxTurnsObserved} [${extremes.maxTurnsStage}]`);

  console.log('\n关卡分布:');
  for (const sid of stageIds) {
    const s = stats.stageStats[sid];
    console.log(`  - ${sid.padEnd(24)} runs=${String(s.runs).padStart(4)}  win=${String(s.wins).padStart(4)}  loss=${String(s.losses).padStart(4)}  maxTurn=${s.maxTurn}`);
  }

  console.log('\n覆盖率摘要:');
  console.log(`  - 15 招技能覆盖: ${allSkillIds.length - uncoveredSkills.length}/${allSkillIds.length} (最低单招次数=${Math.min(...Object.values(stats.skillCounts))})`);
  console.log(`  - 4 档魔力增幅: ${Object.entries(stats.ampCounts).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  console.log(`  - 4 档缩圈判定: ${Object.entries(stats.ringGradeCounts).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  console.log(`  - 4 档格挡校验: ${Object.entries(stats.blockGradeCounts).map(([k, v]) => `${k}=${v}`).join(', ')}`);

  if (failures.length > 0) {
    console.error(`\n❌ 发现 ${stats.failedRuns} 处不变量失败 (展示前 ${failures.length} 条):`);
    for (const f of failures) {
      console.error('  ✗ ' + f);
    }
  }
  if (uncoveredSkills.length > 0) {
    console.error(`❌ 未覆盖技能: ${uncoveredSkills.join(', ')}`);
  }
  if (uncoveredAmps.length > 0) {
    console.error(`❌ 未覆盖增幅档位: ${uncoveredAmps.join(', ')}`);
  }
  if (uncoveredRings.length > 0) {
    console.error(`❌ 未覆盖缩圈判定: ${uncoveredRings.join(', ')}`);
  }
  if (uncoveredBlocks.length > 0) {
    console.error(`❌ 未覆盖格挡判定: ${uncoveredBlocks.join(', ')}`);
  }

  const ok = stats.failedRuns === 0
    && errors.length === 0
    && uncoveredSkills.length === 0
    && uncoveredAmps.length === 0
    && uncoveredRings.length === 0
    && uncoveredBlocks.length === 0;

  console.log(ok ? '\n✅ Combat Fuzz 压测全部通过（0 异常 / 0 NaN / 0 越界 / 0 死锁）' : '\n❌ Combat Fuzz 压测未通过');
  process.exit(ok ? 0 : 1);
}

main();
