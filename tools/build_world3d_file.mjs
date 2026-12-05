#!/usr/bin/env node
/**
 * tools/build_world3d_file.mjs
 * Builds file:// classic-script runtime artifacts for WorldStage3D:
 *   1. js/world3d/world-engine.file.min.js  (classic IIFE bundle of Three.js + PBR + WorldEngine + Bridge)
 *   2. js/world3d/scenes-file/<id>.js       (45 lazy-loaded classic scripts, zero CORS under file://)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO = path.resolve(__dirname, '..');
const WORLD_DIR = path.join(REPO, 'js', 'world3d');
const SCENES_DIR = path.join(WORLD_DIR, 'scenes');
const SCENES_FILE_DIR = path.join(WORLD_DIR, 'scenes-file');

fs.mkdirSync(SCENES_FILE_DIR, { recursive: true });

// 1. Transform all 45 ESM scene modules into classic lazy-loaded scripts
const files = fs.readdirSync(SCENES_DIR).filter((f) => f.endsWith('.js')).sort();
for (const f of files) {
  const id = f.slice(0, -3);
  const src = fs.readFileSync(path.join(SCENES_DIR, f), 'utf8');
  // Replace top-level ESM exports with local declarations and register onto window.__WORLD3D_SCENES__
  const classicBody = src
    .replace(/\bexport\s+const\s+SCENE_META\b/g, 'const SCENE_META')
    .replace(/\bexport\s+function\s+buildScene\b/g, 'function buildScene')
    .replace(/\bexport\s+default\s+/g, 'const __defaultExport = ');

  const wrapped = `(function(global){\n'use strict';\n${classicBody}\nglobal.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);\nglobal.__WORLD3D_SCENES__[${JSON.stringify(id)}] = { SCENE_META: SCENE_META, buildScene: buildScene };\n})(window);\n`;
  const outPath = path.join(SCENES_FILE_DIR, f);
  fs.writeFileSync(outPath, wrapped, 'utf8');
  execFileSync(process.execPath, ['--check', outPath], { stdio: 'pipe' });
}
console.log(`[build_world3d_file] Generated & syntax-checked ${files.length} classic lazy scene files in js/world3d/scenes-file/`);

// 2. Bundle WorldStage3D core engine + bridge into classic IIFE via npx -y esbuild
const entry = path.join(WORLD_DIR, 'world-game-bridge.js');
const outBundle = path.join(WORLD_DIR, 'world-engine.file.min.js');
const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
execFileSync(npxCmd, [
  '-y', 'esbuild',
  entry,
  '--bundle',
  '--minify',
  '--format=iife',
  '--target=es2020',
  '--external:./scenes/*',
  `--outfile=${outBundle}`,
], { cwd: REPO, stdio: 'inherit', shell: process.platform === 'win32' });

const szKB = Math.round(fs.statSync(outBundle).size / 1024);
console.log(`[build_world3d_file] Built ${path.relative(REPO, outBundle)} (${szKB} KB)`);
