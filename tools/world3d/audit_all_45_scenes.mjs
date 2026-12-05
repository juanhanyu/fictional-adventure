#!/usr/bin/env node
/**
 * tools/world3d/audit_all_45_scenes.mjs
 * Cross-platform (Linux / Windows) structural, syntax, 5-stage pass, portal,
 * innovation & classic file:// mirror auditor for all 45 World3D scenes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO = path.resolve(__dirname, '..', '..');
const SCENES_DIR = path.join(REPO, 'js', 'world3d', 'scenes');
const SCENES_FILE_DIR = path.join(REPO, 'js', 'world3d', 'scenes-file');
const REGISTRY_URL = pathToFileURL(path.join(REPO, 'js', 'world3d', 'world-map-registry.js')).href;

const { WORLD_SCENE_LIST, validateWorldGraph } = await import(REGISTRY_URL);
const REQUIRED_PASSES = ['精制', '再精细化', '高质量化', '创意化', '检查'];

const graph = validateWorldGraph();
console.log(`Graph check: ok=${graph.ok}, scenes=${graph.count}, reachable=${graph.reachable}`);
if (!graph.ok) {
  console.error('Graph errors:', graph.errors);
  process.exit(1);
}

const rows = [];
const failures = [];

for (const meta of WORLD_SCENE_LIST) {
  const fp = path.join(SCENES_DIR, `${meta.id}.js`);
  const fpClassic = path.join(SCENES_FILE_DIR, `${meta.id}.js`);
  if (!fs.existsSync(fp)) {
    failures.push({ id: meta.id, err: 'MISSING ESM SCENE FILE' });
    continue;
  }
  const src = fs.readFileSync(fp, 'utf8');
  const lines = src.split(/\r?\n/).length;

  try {
    execFileSync(process.execPath, ['--check', fp], { stdio: 'pipe' });
  } catch (e) {
    failures.push({ id: meta.id, err: 'SYNTAX ERROR: ' + (e.stderr?.toString() || e.message) });
    continue;
  }

  let mod;
  try {
    mod = await import(pathToFileURL(fp).href);
  } catch (e) {
    failures.push({ id: meta.id, err: 'IMPORT ERROR: ' + e.message });
    continue;
  }

  const sm = mod.SCENE_META;
  const issues = [];
  if (!sm) issues.push('Missing SCENE_META');
  if (typeof mod.buildScene !== 'function') issues.push('Missing buildScene()');
  if (lines < 350) issues.push(`Too short (${lines} lines < 350)`);
  if (!fs.existsSync(fpClassic)) issues.push('Missing file:// classic mirror (run: node tools/build_world3d_file.mjs)');

  const passes = Array.isArray(sm?.qualityPasses) ? sm.qualityPasses : [];
  for (const rp of REQUIRED_PASSES) {
    if (!passes.some((p) => String(p).includes(rp))) {
      issues.push(`Missing quality pass: ${rp}`);
    }
  }
  const innos = Array.isArray(sm?.innovations) ? sm.innovations : [];
  if (innos.length < 2) issues.push(`Need >=2 innovations (has ${innos.length})`);
  if (!src.includes('buildPortalsFromMeta')) issues.push('Does not use buildPortalsFromMeta');
  if (!src.includes('interactables')) issues.push('Missing interactables');
  if (!src.includes('dispose')) issues.push('Missing dispose()');

  rows.push({
    id: meta.id,
    squad: meta.squad,
    lines,
    conns: meta.connections.length,
    innovations: innos.length,
    issues,
  });
  if (issues.length) failures.push({ id: meta.id, err: issues.join('; ') });
}

let totalLines = 0;
console.log(`\nAudited ${rows.length}/${WORLD_SCENE_LIST.length} scenes:`);
for (const r of rows) {
  totalLines += r.lines;
  const status = r.issues.length ? 'WARN: ' + r.issues.join(' | ') : 'PASS';
  console.log(`  [S${r.squad}] ${r.id.padEnd(22)} ${String(r.lines).padStart(4)} lines | portals:${r.conns} | inno:${r.innovations} | ${status}`);
}
console.log(`\nTotal scene code lines: ${totalLines}`);
console.log(`Failures: ${failures.length}`);
if (failures.length) {
  console.error('\nFAILURES:', JSON.stringify(failures, null, 2));
  process.exit(1);
}
