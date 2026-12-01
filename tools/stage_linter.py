#!/usr/bin/env python3
"""Check authored stage directions with the game's Stage Director reducer."""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
VM = r'''
const fs = require('node:fs');
const vm = require('node:vm');
let parser;
try {
  parser = require('acorn');
} catch (error) {
  // Node 22+ ships Acorn for its own JavaScript tooling.
  const source = process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];
  if (!source) throw new Error('Use Node 22+ or install the Acorn parser.');
  parser = {};
  new Function('exports', source)(parser);
}

const files = ['game.js', 'js/story.js', 'js/story-vol3.js', 'js/story-vol4.js', 'js/branching-director.js'];
const helpers = new Set(['T', 'N', 'DUO', 'MONO', 'DIM', 'say', 'duoLine', 'SCENE_CUT', 'ENTER', 'EXIT', 'TALK', 'THINK', 'NARR']);
const metadata = new WeakMap();
const arrayLines = new WeakMap();
const reached = new Set();
const context = vm.createContext({
  console: { log() {}, warn() {} },
  WalletEconomy: { legacy: v => v, copper: v => v, silver: v => v, gold: v => v },
  __stageAt(value, file, line) {
    if (value && typeof value === 'object') metadata.set(value, { file, line });
    return value;
  },
  __stageArray(value, file, lines) {
    arrayLines.set(value, { file, lines });
    return value;
  }
});
context.window = context;
const sources = new Map();
const matches = [];

function visit(node, callback) {
  if (!node || typeof node.type !== 'string') return;
  callback(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => visit(child, callback));
    else visit(value, callback);
  }
}

for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const tree = parser.parse(source, { ecmaVersion: 'latest', locations: true });
  const edits = [];
  function wrap(node, name, suffix) {
    const size = node.end - node.start;
    edits.push({ pos: node.start, insert: name + '(', open: true, size },
      { pos: node.end, insert: suffix + ')', open: false, size });
  }
  visit(tree, node => {
    const at = ',' + JSON.stringify(file) + ',' + node.loc.start.line;
    if (node.type === 'ObjectExpression' || node.type === 'CallExpression' && helpers.has(node.callee.name)) {
      wrap(node, '__stageAt', at);
    }
    if (node.type === 'ArrayExpression' && node.elements.some(item => typeof item?.value === 'string')) {
      wrap(node, '__stageArray', ',' + JSON.stringify(file) + ',' +
        JSON.stringify(node.elements.map(item => item?.loc.start.line || node.loc.start.line)));
    }
    if (node.type === 'CallExpression') {
      const index = { playLines: 0, launchVignetteFreeTalk: 4 }[node.callee.name];
      const array = node.arguments[index];
      if (array?.type === 'ArrayExpression') matches.push({ file, array, line: array.loc.start.line });
    }
  });
  edits.sort((a, b) => a.pos - b.pos || Number(a.open) - Number(b.open) ||
    (a.open ? b.size - a.size : a.size - b.size));
  sources.set(file, { source, tree, edits });
}

function instrument(file, node) {
  const { source, edits } = sources.get(file);
  const start = node?.start ?? 0;
  const end = node?.end ?? source.length;
  let output = '';
  let position = start;
  for (const edit of edits) {
    const inside = edit.open ? edit.pos >= start && edit.pos < end : edit.pos > start && edit.pos <= end;
    if (!inside) continue;
    output += source.slice(position, edit.pos) + edit.insert;
    position = edit.pos;
  }
  return output + source.slice(position, end);
}
function run(source, filename, ctx = context) {
  return vm.runInContext(source, ctx, { filename, timeout: 2000 });
}

const engine = sources.get('game.js');
const start = engine.source.indexOf('// ========== STAGE STATE ==========');
const end = engine.source.indexOf('// ========== STAGE DOM ==========');
if (start < 0 || end < start) throw new Error('Stage Director reducer block missing');
const definitions = new Set(['SCENES', 'LOCS', 'CHARS']);
for (const statement of engine.tree.body) {
  if (statement.declarations?.some(item => definitions.has(item.id.name)) ||
      ['speakerIdFromName', 'stageScenePov'].includes(statement.id?.name)) {
    run(instrument('game.js', statement), 'game.js:' + statement.loc.start.line);
  }
}
run(engine.source.slice(start, end), 'game.js Stage Director');
const api = run('({ createStageState, reduceStage, normalizeStageLine, stageScenePov, CHARS, LOCS })', 'Stage API');
const gameScenes = run('SCENES', 'Game scenes');
for (const statement of engine.tree.body) {
  const assignment = statement.expression;
  if (assignment?.type === 'AssignmentExpression' && assignment.left.object?.name === 'SCENES') {
    run(instrument('game.js', statement), 'game.js:' + statement.loc.start.line);
  }
}
const originalScenes = Object.entries(gameScenes);
for (const file of files.slice(1, 4)) run(instrument(file), file);
const packs = [context.STORY_SCENES, context.STORY_VOL3_SCENES, context.STORY_VOL4_SCENES];
Object.assign(gameScenes, ...packs);
const branching = files[4];
const branchBody = sources.get(branching).tree.body[0].expression.callee.body.body;
const duo = branchBody.find(node => node.id?.name === 'duoLine');
context.duoLine = run('(' + instrument(branching, duo) + ')', branching);
run(instrument(branching), branching);

const scenes = Object.entries(gameScenes);
const paths = [];
const unsupported = [];
const transitions = [];
let checks = 0;
const violations = [];

function location(value, array, index, fallback) {
  const at = metadata.get(value);
  if (at) return at;
  const listing = arrayLines.get(array);
  return listing ? { file: listing.file, line: listing.lines[index] ?? fallback.line } : fallback;
}
function verify(before, after, command, at, id) {
  checks++;
  const actors = Object.entries(after.actors);
  const add = message => violations.push({ ...at, id, message });
  const permitsCut = command.povId !== before.povId || command.loc !== before.loc ||
    command.mode !== before.mode || command.cgKey !== before.cgKey ||
    !command.hold && (command.cut || command.bgKey !== before.bgKey);
  if (after.shotId !== before.shotId + Number(Boolean(permitsCut))) add('Unauthorized shot boundary');
  for (const [actor, entry] of actors) {
    const locked = before.seatsByActor[actor];
    if (!permitsCut && locked && locked !== entry.seat) {
      add(actor + ' moved from ' + locked + ' to ' + entry.seat + ' in one shot');
    }
  }
  if (new Set(actors.map(([, actor]) => actor.seat)).size !== actors.length) add('Duplicate stage seat');
  if (command.displayed && (!command.speakerId || ['narr', 'think'].includes(command.kind)) && after.focusId) {
    add('Narration or thought highlights ' + after.focusId);
  }
  if (after.cgKey && (actors.length || after.focusId || after.camera?.target)) add('CG retains ordinary portraits or camera focus');
  if (before.cgKey && !after.cgKey) {
    const entered = new Set(command.enter.map(actor => actor.id));
    if (actors.some(([id]) => !entered.has(id))) add('Exiting CG restores a portrait without ENTER');
  }
}

function restOf(rows, index) {
  const tail = rows.slice(index);
  const listing = arrayLines.get(rows);
  if (listing) arrayLines.set(tail, { file: listing.file, lines: listing.lines.slice(index) });
  return tail;
}
function scan(rows, id, initial, parent, prefix = [], variant = 'authored', decisions = new Set()) {
  const events = [...prefix];
  let state = initial;
  let cues = [];
  let cueCG = false;
  function update(line, at, options) {
    const command = api.normalizeStageLine(line, state, id.split('/')[0], cueCG);
    const before = state;
    state = api.reduceStage(state, { ...command, ...options });
    verify(before, state, command, at, id);
    const cut = line.stage || {};
    const hasPause = Boolean(line.card || line.povCut || cut.povCut ||
      [line.wait, line.beatPause, cut.beatPause].some(value => Number.isFinite(value) && value > 0));
    reached.add(at.file + ':' + at.line);
    events.push({ ...at, text: typeof line.text === 'string' ? line.text : '', hasPause,
      card: line.card && [line.card.vol, line.card.title, line.card.t, line.card.s].filter(Boolean).join(' '),
      spoken: Boolean(command.speakerId), displayed: command.displayed,
      shot: state.shotId, beforeShot: before.shotId, bg: state.bgKey, loc: state.loc,
      pov: state.povId, beforePov: before.povId, cg: state.cgKey, beforeCG: before.cgKey,
      actors: Object.keys(state.actors), beforeActors: Object.keys(before.actors),
      enters: command.enter.map(actor => actor.id), exits: command.exit,
      explicitPortraits: (line.portraits || []).filter(Boolean).map(actor => actor.id)
    });
  }
  for (const [index, raw] of rows.entries()) {
    if (!raw) continue;
    const line = typeof raw === 'string' ? { text: raw } : raw;
    if (typeof line !== 'object') continue;
    const at = location(raw, rows, index, parent);
    if (line.if) {
      decisions.add(raw);
      if (variant === 'skip-conditional' || variant === raw) continue;
    }
    if (line.stage && Object.keys(line).every(key => ['stage', 'kind', 'if'].includes(key))) {
      cues.push({ line, at });
      continue;
    }
    const dialogue = api.normalizeStageLine(line, state, id.split('/')[0]);
    const priorCG = state.cgKey;
    for (const cue of cues) {
      update(cue.line, cue.at, { protectedSpeakerId: dialogue.speakerId, entryBeat: state.beat + Number(dialogue.displayed) });
    }
    cues = [];
    cueCG = !!state.cgKey && priorCG !== state.cgKey;
    update(line, at);
    cueCG = false;
    if (Array.isArray(line.choices)) {
      for (const [choiceIndex, choice] of line.choices.entries()) {
        const branch = id + '/choice' + (choiceIndex + 1) + '@' + at.line;
        if (Array.isArray(choice?.lines)) {
          const ending = scan(choice.lines, branch, state, at, events, variant, decisions);
          if (ending) scan(restOf(rows, index + 1), branch, ending.state, at, ending.events, variant, decisions);
        }
        if (choice?.goto) transitions.push({ id: branch, dest: choice.goto, events: events.slice(), at });
      }
    } else if (typeof line.choices === 'function') {
      unsupported.push({ ...at, id, reason: 'dynamic choices' });
    }
    if (line.goto) transitions.push({ id, dest: line.goto, events: events.slice(), at });
    if (line.goto || line.freeRoam) {
      paths.push({ id, events });
      return null;
    }
  }
  for (const { line, at } of cues) update(line, at);
  paths.push({ id, events });
  return { state, events };
}

const headers = {};
for (const [id, scene] of scenes) {
  headers[id] = { ...metadata.get(scene), pov: api.stageScenePov(id, scene),
    pause: Boolean(scene.card || scene.povCut || scene.beatPause),
    first: (scene.lines || []).slice(0, 3).some(row => row?.card || row?.povCut || row?.beatPause || row?.wait) };
}
function scanScene(id, scene, displayId = id) {
  const state = api.createStageState({ mode: scene.mode, bgKey: scene.bg || api.LOCS[scene.loc]?.bg || '',
    povId: api.stageScenePov(id, scene), loc: scene.loc });
  if (!Array.isArray(scene.lines)) return;
  scanVariants(scene.lines, displayId, state, metadata.get(scene));
}
function scanVariants(rows, id, state, at) {
  const decisions = new Set();
  scan(rows, id, state, at, [], 'authored', decisions);
  if (!decisions.size) return;
  const skipped = new Set();
  scan(rows, id, state, at, [], 'skip-conditional', skipped);
  for (const line of decisions) scan(rows, id, state, at, [], line);
}
for (const [id, scene] of scenes) scanScene(id, scene);
for (const [id, scene] of originalScenes) if (gameScenes[id] !== scene) scanScene(id, scene, id + '/game-fallback');

const rowFields = new Set(['text', 'stage', 'kind', 'pov', 'povId', 'if', 'portraits', 'speaker', 'speakerId', 'ch', 'emo',
  'bg', 'loc', 'cg', 'wait', 'beatPause', 'povCut', 'card', 'choices', 'goto', 'freeRoam']);
function projectRows(file, array) {
  function value(node) {
    return run('(' + instrument(file, node) + ')', file + ':' + node.loc.start.line);
  }
  const rows = array.elements.map(node => {
    if (!node || node.type === 'SpreadElement') return null;
    try {
      return value(node);
    } catch (error) {
      if (error.name !== 'ReferenceError') throw error;
      if (node.type !== 'ObjectExpression') return null;
      const row = {};
      for (const property of node.properties) {
        const key = property.key?.name ?? property.key?.value;
        if (!rowFields.has(key)) continue;
        try {
          row[key] = value(property.value);
        } catch (missing) {
          if (missing.name !== 'ReferenceError') throw missing;
          if (key === 'text') row.text = () => '';
        }
      }
      return context.__stageAt(row, file, node.loc.start.line);
    }
  });
  return context.__stageArray(rows, file, array.elements.map(node => node?.loc.start.line));
}
for (const { file, array, line } of matches) {
  const at = { file, line };
  const id = 'playback@' + line;
  try {
    const rows = run('(' + instrument(file, array) + ')', file + ':' + line);
    scanVariants(rows, id, api.createStageState(), at);
  } catch (error) {
    if (error.name !== 'ReferenceError') throw error;
    scanVariants(projectRows(file, array), id, api.createStageState(), at);
    unsupported.push({ ...at, id, reason: 'static fields only: ' + error.message });
  }
}

const probeAt = { file: 'game.js', line: engine.source.slice(0, start).split('\n').length };
const probes = [
  { stage: { enter: [{ id: 'sylvia' }, { id: 'aino', seat: 'right' }] } },
  { text: 'talk', ch: 'aino' },
  { text: 'narration', stage: { enter: [{ id: 'aino', seat: 'left' }] } },
  { text: 'thought', kind: 'think', thinkerId: 'aino', stage: { focus: 'aino' } },
  { text: 'CG', cg: 'probe.webp', portraits: [{ id: 'aino' }] },
  { text: 'return', cg: 'end' }
];
let probeState = api.createStageState();
for (const line of probes) {
  const command = api.normalizeStageLine(line, probeState);
  const next = api.reduceStage(probeState, command);
  verify(probeState, next, command, probeAt, 'stage-regression-probe');
  probeState = next;
}
const chapterLists = [context.STORY_CHAPTERS, context.STORY_VOL3_CHAPTERS, context.STORY_VOL4_CHAPTERS]
  .filter(Array.isArray).map(list => list.map(chapter => chapter.id));
const aliases = { beatrice: ['贝蒂'], sylvia: ['眷寒渔'], claude: ['父亲'], sophia: ['母亲'], reno: ['叔叔'] };
const names = Object.fromEntries(Object.entries(api.CHARS).map(([id, actor]) =>
  [id, [...new Set([actor.short, actor.name, ...(aliases[id] || [])])].filter(Boolean)]));
console.log(JSON.stringify({ paths, transitions, headers, chapterLists, names, checks, violations, unsupported,
  coverage: Object.fromEntries(files.map(file => [file, [...reached].filter(key => key.startsWith(file + ':')).length])) }));
'''

DEPARTURE = re.compile(r"转身离开|离开|走远|逃出|出了公爵府|出了门|独自")
HYPOTHETICAL = re.compile(r"每次|每回|^(?:如果|假如|等)|(?:想|会|能|要|将|等|若|还没|不能|别|没必要|决定|准备|打算|不要|不得不|必须)(?:再|先|自己|尽快)?$")
NON_ACTOR = re.compile(r"(?:马车|车轮|脚步声|足音|蹄声|声响|声音|哭声|风声|灯光|影子|思绪|目光|的手)[^，。！？；]{0,6}$")
NIGHT = re.compile(r"深夜|午夜|夜袭|雪夜|火光|烛火|月色|星辰祭[^。；！？]{0,9}烟花夜|雨夜")
NIGHT_IMAGE = re.compile(r"(?:^|\s)(?:bg-img-[\w-]*(?:night|moonlit|firelit|dusk)[\w-]*|bg-img-uni|bg-night|bg-dusk|bg-filter-night)(?:\s|$)")
DAY_IMAGE = re.compile(r"(?:^|\s)(?:bg-img-[\w-]+|bg-(?:sun|day|garden|outdoor))(?:\s|$)")
AERIAL = re.compile(r"(?:^|\s)bg-img-(?:uni|academy|aerial|overview|campus(?:-overview|-aerial)?|[\w-]+-(?:aerial|overview))(?:\s|$)")
CLIMAX = {
    "parents_battle.webp": "西翼",
    "beatrice_battle.webp": "东翼",
    "parting.webp": "东翼",
    "reno_battle.webp": "主廊岔口",
    "reno_diji.webp": "主廊岔口",
}
ACTION = re.compile(r"交锋|交手|开打|打了起来|迎战|盾仰翻|击飞|砸飞|被击|被打|被掀翻|被[^。]{0,8}绊住|挥(?:剑|杖)|斩(?:落|下|向)|劈(?:开|向)|刺(?:穿|来|向)|"
                    r"撞穿|撞碎|破墙|打穿|贯穿|折断|走廊炸开|战斗持续|火焰[^。]{0,10}(?:涌|倾|卷)|火光[^。]{0,9}涌|热流[^。]{0,14}爆开|"
                    r"石板[^。]{0,14}(?:竖起|翘起|碎裂)|地面开始变形|从.{0,6}撞进来|冲进来[^。]{0,12}退")
PARTING = re.compile(r"告别|诀别|死别|不要|你也走|一起走|我带你|我.{0,7}挡一下|我留|你跑|走远一点|跑远一点|送.{0,7}离开|掰开.{0,7}手|抱住|替.{0,5}擦泪")
ANTICIPATION = re.compile(r"听(?:见|到)|听说|传闻|动静|尚未(?:交锋|交手)|还没(?:出手|开打)|没有(?:交手|武器)|刚从.{0,12}出来")
HEADING = re.compile(r"^(?:[（「【\s]*(?:公爵府)?(西翼|东翼|主廊岔口|城外|城墙外|密道出口))(?=[。·，：\s）】]|$)")
POV_MARKER = re.compile(r"^(?:以下|以上)[^。！？]{0,35}无从知晓|^(?:回到|切回|转至).{1,12}视角")
AFTERGLOW = re.compile(r"再也(?:没有|没能|见不到)|最后一眼|永别|诀别|从此再也|合上了眼|闭上了眼[。！？]?$")
UNREALIZED = re.compile(r"(?:尚未|还没|未曾|没有|打算|准备|即将|据说|听说)[^。！？；，]{0,9}$")


def source(event):
    return f"{event['file']}:{event['line']}"


def shows_action(pattern, text):
    return any(not UNREALIZED.search(text[:match.start()]) for match in pattern.finditer(text))


def departed(text, actors, names, event):
    """Return known departing actors, then an ambiguous candidate if the prose warrants review."""
    for match in DEPARTURE.finditer(text):
        clause = text[max(text.rfind(mark, 0, match.start()) for mark in "。！？；，：\n") + 1:match.start()]
        suffix = text[match.end():match.end() + 12]
        if HYPOTHETICAL.search(clause) or NON_ACTOR.search(clause):
            continue
        if match.group() == "离开" and not re.search(r"了|$|[，。！？；]|房|门|府|学院|庄园|这里|那里|小镇|书房|餐厅|大厅|城|宿舍|现场", suffix):
            continue
        if match.group() == "走远" and not re.match(r"(?:了|以后|之后|才|[，。！？；]|$)", suffix):
            continue
        mentioned = sorted(
            ((clause.rfind(name), actor) for actor, aliases in names.items() for name in aliases if name in clause),
            reverse=True,
        )
        subject = mentioned[0][1] if mentioned else None
        if re.match(r"(?:我(?!们)|自己)", clause) and event["pov"] in names:
            subject = event["pov"]
        if match.group() == "独自":
            if not re.match(r"(?:一人|站|坐|留|走|停|等|待|往|回|出|进|来到|度过|抱着|沿着|在)", suffix):
                continue
            if "这个念头" in text[match.end():match.end() + 20]:
                continue
            return set(actors) - {subject} if subject else set(), len(actors) > 1 and not subject
        if subject:
            return {subject} & actors, False
        # A pronoun can be resolved confidently when only one character was on screen.
        if len(actors) == 1 and re.match(r"(?:她|他)(?!们)", clause) and not event["spoken"]:
            return set(actors), False
        if not event["spoken"] and re.match(r"(?:她|他|我们|两人|众人|姐妹)", clause):
            return set(), True
    return set(), False


def inspect(data):
    issues = {}

    def issue(rule, level, event, scene, message):
        key = (rule, event["file"], event["line"], message)
        issues.setdefault(key, {
            "rule": rule, "level": level, "file": event["file"], "line": event["line"],
            "scene": scene, "message": message, "text": event.get("text", ""),
        })

    for failure in data["violations"]:
        issue(6, "ERROR", failure, failure["id"], failure["message"])

    for path in data["paths"]:
        scene = path["id"]
        events = path["events"]
        pause = False
        previous = None
        region = None
        aerial_signature = None
        pending_pov = None
        for index, event in enumerate(events):
            text = event["text"]
            actors = set(event["actors"])
            displayed = event["displayed"]
            following = events[index + 1:]
            next_beat = next((row for row in following if row["displayed"]), None)
            can_pause = pause or event["hasPause"]

            if text and actors:
                # Tolerate one complete beat of reaction before the actor must be gone.
                later = next_beat
                if later and later["shot"] == event["shot"]:
                    suspects, ambiguous = departed(text, actors, data["names"], event)
                    lingering = set(later["actors"]) & actors
                    if suspects & lingering:
                        issue(1, "ERROR", event, scene,
                              f"离场后仍在下一拍（{source(later)}）驻场：{', '.join(sorted(suspects & lingering))}")
                    elif ambiguous and lingering == actors:
                        issue(1, "WARN", event, scene, f"离场指代需核对，下一拍仍保留 {', '.join(sorted(lingering))}")

            cg = event["cg"]
            if cg in CLIMAX and cg != event["beforeCG"]:
                if event["actors"] or event["explicitPortraits"] or event["enters"] and not event["spoken"]:
                    issue(2, "ERROR", event, scene, f"{cg} 触发拍仍配置普通立绘")
                pattern = PARTING if cg == "parting.webp" else ACTION
                nearby = next_beat if next_beat and next_beat["cg"] == cg else None
                previous_action = (previous and previous["cg"] and CLIMAX.get(previous["cg"]) == CLIMAX[cg]
                                   and previous["pov"] == event["pov"] and shows_action(pattern, previous["text"]))
                if not shows_action(pattern, text) and not previous_action:
                    reason = "本拍只有动静、预告或准备" if ANTICIPATION.search(text) else "本拍没有对应动作或诀别"
                    hint = f"（后续同图 {source(nearby)}）" if nearby else ""
                    issue(2, "ERROR", event, scene, f"{cg} 提前触发，{reason}{hint}")

            title = event.get("card") or ""
            heading = HEADING.search(text) if text and not event["spoken"] else None
            next_region = (
                CLIMAX.get(cg) or (heading.group(1) if heading else None) or
                next((place for place in ("西翼", "东翼", "主廊岔口", "城外") if place in title), None)
            )
            if next_region == "城墙外" or next_region == "密道出口":
                next_region = "城外"
            region_cut = bool(next_region and region and next_region != region)
            marker = bool(text and not event["spoken"] and POV_MARKER.search(text))
            if event["beforePov"] != event["pov"] or region_cut or marker:
                if previous and not can_pause and not pending_pov:
                    detail = f"{region} → {next_region}" if region_cut else "视角交接"
                    issue(3, "ERROR", event, scene, f"{detail} 缺少停顿或转场卡")
                pending_pov = can_pause
            if next_region:
                region = next_region
            if (displayed and previous and event["bg"] != previous["bg"] and
                    AFTERGLOW.search(previous["text"]) and not can_pause and not pending_pov):
                issue(3, "ERROR", event, scene, f"情绪收尾（{source(previous)}）后硬切新场景")

            day_bg = DAY_IMAGE.search(event["bg"]) and not NIGHT_IMAGE.search(event["bg"])
            if not cg and text and NIGHT.search(text) and day_bg:
                # A memory, a prediction, or a light source seen in daylight does not set scene time.
                night_word = NIGHT.search(text)
                prefix = text[:night_word.start()]
                if not re.search(r"想起|回忆|想象|听说|那晚|昨晚|昨天|今晚|今夜|明晚|到了夜里|曾经|白天|大白天", prefix):
                    issue(4, "WARN", event, scene, f"「{night_word.group()}」仍使用日景 {event['bg']}")
            if not cg and displayed and actors and AERIAL.search(event["bg"]):
                signature = (event["bg"], tuple(sorted(actors)))
                if signature != aerial_signature:
                    issue(5, "WARN", event, scene, f"总观背景 {event['bg']} 上留有前景立绘：{', '.join(signature[1])}")
                aerial_signature = signature
            else:
                aerial_signature = None
            if displayed:
                previous = event
                pause = False
                pending_pov = None
            elif event["hasPause"]:
                pause = True

    for edge in data["transitions"]:
        target = data["headers"].get(edge["dest"])
        if not target or target["pause"] or target["first"] or not edge["events"]:
            continue
        last = edge["events"][-1]
        tail = []
        for row in reversed(edge["events"][:-1]):
            tail.append(row)
            if row["displayed"]:
                break
        ending = next((row for row in tail if row["displayed"]), last)
        if (last["pov"] != target["pov"] or AFTERGLOW.search(ending["text"])) and not any(
            row["hasPause"] for row in [last, *tail]
        ):
            issue(3, "ERROR", edge["at"], edge["id"], f"跳转至 {edge['dest']} 缺少停顿或转场卡")

    for chapters in data["chapterLists"]:
        for origin, dest in zip(chapters, chapters[1:]):
            first = data["headers"].get(origin)
            second = data["headers"].get(dest)
            if not first or not second or first["pov"] == "sylvia" or second["pov"] != "sylvia":
                continue
            if not second["pause"] and not second["first"]:
                ending_paths = [p["events"] for p in data["paths"] if p["id"] == origin]
                if not any(any(row["hasPause"] for row in path[-2:]) for path in ending_paths):
                    issue(3, "ERROR", second, dest, f"间章 {origin} 返回主线，缺少停顿或转场卡")
    return sorted(issues.values(), key=lambda item: (item["rule"], item["file"], item["line"], item["message"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="emit structured coverage and diagnostics")
    parser.add_argument("--strict", action="store_true", help="fail the gate on warnings as well")
    args = parser.parse_args()
    try:
        result = subprocess.run(
            ["node", "-"], cwd=ROOT, input=VM, encoding="utf-8", capture_output=True, check=True, timeout=45
        )
        data = json.loads(result.stdout)
        issues = inspect(data)
    except (OSError, subprocess.SubprocessError, ValueError) as error:
        detail = getattr(error, "stderr", None) or str(error)
        print(f"Stage linter could not complete\n{detail}", file=sys.stderr)
        return 2

    counts = Counter(issue["level"] for issue in issues)
    rules = {
        str(rule): {level: sum(i["rule"] == rule and i["level"] == level for i in issues)
                    for level in ("ERROR", "WARN")}
        for rule in range(1, 7)
    }
    summary = {
        "files": data["coverage"], "scenes": len(data["headers"]), "paths": len(data["paths"]),
        "stage_assertions": data["checks"], "errors": counts["ERROR"], "warnings": counts["WARN"], "rules": rules,
    }
    if args.json:
        print(json.dumps({"summary": summary, "issues": issues, "unresolved": data["unsupported"]}, ensure_ascii=False))
    else:
        for finding in issues:
            print(f"{source(finding)} {finding['level']} R{finding['rule']} [{finding['scene']}] {finding['message']}")
        for row in data["unsupported"]:
            print(f"{source(row)} INFO [{row['id']}] closure unavailable: {row['reason']}")
        print(f"Stage linter · {len(data['coverage'])} files · {summary['scenes']} scenes · {summary['paths']} paths · "
              f"{data['checks']} reducer steps · {summary['errors']} errors · {summary['warnings']} warnings")
        print("  " + " · ".join(f"R{rule} {levels['ERROR']}E/{levels['WARN']}W" for rule, levels in rules.items()))
    return int(bool(counts["ERROR"] or args.strict and counts["WARN"]))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    raise SystemExit(main())
