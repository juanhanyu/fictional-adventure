#!/usr/bin/env node
/**
 * tools/build_world3d_file.mjs
 * Builds file:// classic-script runtime artifacts for WorldStage3D:
 *   1. js/world3d/scenes-file/<id>.js       (45 lazy-loaded classic scripts, zero CORS under file://;
 *                                            automatically embeds js/world3d/layers/<id>/{far,near,props}.js
 *                                            onto window.__WORLD3D_LAYERS__[id] when present)
 *   2. js/world3d/layers/manifest.js        (ESM LAYER_MANIFEST auto-generated from layers/<id>/{far,near,props}.js
 *                                            for zero-404 dual-protocol discovery)
 *   3. js/world3d/world-engine.file.min.js  (classic IIFE bundle of Three.js + PBR + WorldEngine + Bridge,
 *                                            exposing window.__WORLD3D_ENHANCED_LAYER_SCENES__)
 *
 * Flags:
 *   --dry-run              Transform & syntax-check all scenes/layers in a temp dir without writing repo files
 *   --print-manifest-json  Print machine-readable ENHANCED_LAYER_SCENES JSON summary
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO = path.resolve(__dirname, '..');
const WORLD_DIR = path.join(REPO, 'js', 'world3d');
const SCENES_DIR = path.join(WORLD_DIR, 'scenes');
const LAYERS_DIR = path.join(WORLD_DIR, 'layers');
const LAYER_MANIFEST_FILE = path.join(LAYERS_DIR, 'manifest.js');
const SCENES_FILE_DIR = path.join(WORLD_DIR, 'scenes-file');
const LAYER_NAMES = ['far', 'near', 'props'];

const REGEX_PRECEDERS = new Set([
  '', '(', '[', '{', ',', ';', ':', '=', '!', '?', '&', '|', '^', '~',
  '+', '-', '*', '%', '<', '>', '=>',
  'return', 'case', 'throw', 'in', 'of', 'typeof', 'void', 'delete',
  'yield', 'await', 'else', 'do', 'new', 'export', 'default',
]);

const EXPR_CONT_PREFIX_OPS = new Set([
  '+', '-', '*', '/', '%', '?', ':', '.', '&', '|', '^', '<', '>', '=', '!',
]);

const EXPR_CONT_KEYWORDS = new Set([
  'in', 'instanceof', 'of',
]);

function isIdentStart(ch) {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === '$';
}

function isIdentPart(ch) {
  return isIdentStart(ch) || (ch >= '0' && ch <= '9');
}

function preserveNewlines(text) {
  const nl = text.match(/\n/g);
  return nl ? '\n'.repeat(nl.length) : '';
}

function skipWsAndComments(src, pos) {
  const len = src.length;
  let i = pos;
  while (i < len) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f' || ch === '\v') {
      i++;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      i += 2;
      while (i < len && src[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i = Math.min(len, i + 2);
      continue;
    }
    break;
  }
  return i;
}

function readIdent(src, pos) {
  if (pos >= src.length || !isIdentStart(src[pos])) return null;
  let end = pos + 1;
  while (end < src.length && isIdentPart(src[end])) end++;
  return { value: src.slice(pos, end), end };
}

function scanStringLiteral(src, pos) {
  const quote = src[pos];
  let i = pos + 1;
  while (i < src.length) {
    if (src[i] === '\\') {
      i += 2;
      continue;
    }
    if (src[i] === quote) return i + 1;
    i++;
  }
  return src.length;
}

function scanRegexLiteral(src, pos) {
  let i = pos + 1;
  let inClass = false;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '[') {
      inClass = true;
      i++;
      continue;
    }
    if (ch === ']') {
      inClass = false;
      i++;
      continue;
    }
    if (!inClass && ch === '/') {
      i++;
      while (i < src.length && /[a-z]/i.test(src[i])) i++;
      return i;
    }
    if (ch === '\n') return i;
    i++;
  }
  return src.length;
}

function scanTemplateChunk(src, pos) {
  // pos points to opening '`' or closing '}' of a ${...} interpolation
  let i = pos + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '`') {
      return { end: i + 1, opensExpr: false };
    }
    if (ch === '$' && src[i + 1] === '{') {
      return { end: i + 2, opensExpr: true };
    }
    i++;
  }
  return { end: src.length, opensExpr: false };
}

function stripComments(text) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "'" || ch === '"') {
      const end = scanStringLiteral(text, i);
      out += text.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '/' && text[i + 1] === '/') {
      i += 2;
      while (i < text.length && text[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && text[i + 1] === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++;
      i = Math.min(text.length, i + 2);
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function skipBalancedExpressionUntil(src, startPos, stopChars) {
  let i = startPos;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  const tplStack = [];
  let prevTok = '=';
  let seenValueToken = false;

  while (i < src.length) {
    const ch = src[i];
    if (ch === '\n' && paren === 0 && bracket === 0 && brace === 0 && tplStack.length === 0) {
      if (seenValueToken && !REGEX_PRECEDERS.has(prevTok)) {
        const nextPos = skipWsAndComments(src, i + 1);
        const nextCh = src[nextPos] || '';
        const nextId = readIdent(src, nextPos);
        const continues =
          nextCh === ',' ||
          nextCh === ';' ||
          EXPR_CONT_PREFIX_OPS.has(nextCh) ||
          (nextId && EXPR_CONT_KEYWORDS.has(nextId.value));
        if (!continues) return i;
      }
      i++;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\f' || ch === '\v') {
      i++;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      i += 2;
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i = Math.min(src.length, i + 2);
      continue;
    }
    if (ch === "'" || ch === '"') {
      i = scanStringLiteral(src, i);
      prevTok = 'STR';
      seenValueToken = true;
      continue;
    }
    if (ch === '`') {
      const r = scanTemplateChunk(src, i);
      i = r.end;
      if (r.opensExpr) {
        tplStack.push(brace);
        brace++;
        prevTok = '{';
      } else {
        prevTok = 'TPL';
        seenValueToken = true;
      }
      continue;
    }
    if (ch === '/' && REGEX_PRECEDERS.has(prevTok)) {
      i = scanRegexLiteral(src, i);
      prevTok = 'REGEX';
      seenValueToken = true;
      continue;
    }
    if (paren === 0 && bracket === 0 && brace === 0 && tplStack.length === 0 && stopChars.has(ch)) {
      return i;
    }
    if (ch === '(') { paren++; prevTok = '('; i++; continue; }
    if (ch === ')') { paren = Math.max(0, paren - 1); prevTok = ')'; seenValueToken = true; i++; continue; }
    if (ch === '[') { bracket++; prevTok = '['; i++; continue; }
    if (ch === ']') { bracket = Math.max(0, bracket - 1); prevTok = ']'; seenValueToken = true; i++; continue; }
    if (ch === '{') { brace++; prevTok = '{'; i++; continue; }
    if (ch === '}') {
      brace = Math.max(0, brace - 1);
      if (tplStack.length > 0 && brace === tplStack[tplStack.length - 1]) {
        tplStack.pop();
        const r = scanTemplateChunk(src, i);
        i = r.end;
        if (r.opensExpr) {
          tplStack.push(brace);
          brace++;
          prevTok = '{';
        } else {
          prevTok = 'TPL';
          seenValueToken = true;
        }
        continue;
      }
      prevTok = '}';
      seenValueToken = true;
      i++;
      continue;
    }
    if (ch === '=' && src[i + 1] === '>') {
      prevTok = '=>';
      i += 2;
      continue;
    }
    if (isIdentStart(ch)) {
      const id = readIdent(src, i);
      prevTok = id.value;
      seenValueToken = true;
      i = id.end;
      continue;
    }
    if (ch >= '0' && ch <= '9') {
      let end = i + 1;
      while (end < src.length && /[0-9a-fA-FxXoObBn._]/.test(src[end])) end++;
      prevTok = 'NUM';
      seenValueToken = true;
      i = end;
      continue;
    }
    prevTok = ch;
    i++;
  }
  return i;
}

function parseBindingPattern(src, pos, names) {
  let p = skipWsAndComments(src, pos);
  if (p >= src.length) return p;

  if (src[p] === '{') {
    p++;
    while (p < src.length) {
      p = skipWsAndComments(src, p);
      if (p >= src.length || src[p] === '}') return Math.min(src.length, p + 1);
      if (src.slice(p, p + 3) === '...') {
        p = parseBindingPattern(src, p + 3, names);
      } else {
        // Property key: identifier, string, number, or computed [expr]
        let keyIdent = null;
        if (src[p] === '[') {
          p = skipBalancedExpressionUntil(src, p + 1, new Set([']']));
          if (src[p] === ']') p++;
        } else if (src[p] === "'" || src[p] === '"') {
          p = scanStringLiteral(src, p);
        } else if (isIdentStart(src[p])) {
          const tok = readIdent(src, p);
          keyIdent = tok.value;
          p = tok.end;
        } else {
          while (p < src.length && /[0-9a-zA-Z._$]/.test(src[p])) p++;
        }
        p = skipWsAndComments(src, p);
        if (src[p] === ':') {
          p = parseBindingPattern(src, p + 1, names);
        } else if (keyIdent) {
          names.push(keyIdent);
        }
      }
      p = skipWsAndComments(src, p);
      if (src[p] === '=') {
        p = skipBalancedExpressionUntil(src, p + 1, new Set([',', '}']));
      }
      p = skipWsAndComments(src, p);
      if (src[p] === ',') { p++; continue; }
      if (src[p] === '}') return p + 1;
    }
    return p;
  }

  if (src[p] === '[') {
    p++;
    while (p < src.length) {
      p = skipWsAndComments(src, p);
      if (p >= src.length || src[p] === ']') return Math.min(src.length, p + 1);
      if (src[p] === ',') { p++; continue; }
      if (src.slice(p, p + 3) === '...') {
        p = parseBindingPattern(src, p + 3, names);
      } else {
        p = parseBindingPattern(src, p, names);
      }
      p = skipWsAndComments(src, p);
      if (src[p] === '=') {
        p = skipBalancedExpressionUntil(src, p + 1, new Set([',', ']']));
      }
      p = skipWsAndComments(src, p);
      if (src[p] === ',') { p++; continue; }
      if (src[p] === ']') return p + 1;
    }
    return p;
  }

  const tok = readIdent(src, p);
  if (tok) {
    names.push(tok.value);
    return tok.end;
  }
  return p;
}

function extractDeclaredNames(src, startPos) {
  const names = [];
  let p = startPos;
  while (p < src.length) {
    const before = p;
    p = parseBindingPattern(src, p, names);
    if (p === before) break;
    p = skipWsAndComments(src, p);
    if (src[p] === '=') {
      p = skipBalancedExpressionUntil(src, p + 1, new Set([',', ';']));
    }
    p = skipWsAndComments(src, p);
    if (src[p] === ',') {
      p++;
      continue;
    }
    break;
  }
  return names;
}

/**
 * Strip top-level ESM `export` keywords from a self-contained layer module
 * (`js/world3d/layers/<id>/{far,near,props}.js`) and collect all exported
 * bindings so it can be wrapped in an isolated classic IIFE returning the
 * exact equivalent module namespace object.
 */
function stripLayerEsmExports(src, relPath) {
  const exportsMap = new Map();
  const out = [];
  let i = 0;
  let braceDepth = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  const tplStack = [];
  let prevSigToken = '';

  while (i < src.length) {
    const ch = src[i];

    // Comments
    if (ch === '/' && src[i + 1] === '/') {
      const start = i;
      i += 2;
      while (i < src.length && src[i] !== '\n') i++;
      out.push(src.slice(start, i));
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const start = i;
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i = Math.min(src.length, i + 2);
      out.push(src.slice(start, i));
      continue;
    }

    // String literals
    if (ch === "'" || ch === '"') {
      const end = scanStringLiteral(src, i);
      out.push(src.slice(i, end));
      i = end;
      prevSigToken = 'STR';
      continue;
    }

    // Template literals
    if (ch === '`') {
      const r = scanTemplateChunk(src, i);
      out.push(src.slice(i, r.end));
      i = r.end;
      if (r.opensExpr) {
        tplStack.push(braceDepth);
        braceDepth++;
        prevSigToken = '{';
      } else {
        prevSigToken = 'TPL';
      }
      continue;
    }

    // Regex literals
    if (ch === '/' && REGEX_PRECEDERS.has(prevSigToken)) {
      const end = scanRegexLiteral(src, i);
      out.push(src.slice(i, end));
      i = end;
      prevSigToken = 'REGEX';
      continue;
    }

    // Structural punctuation
    if (ch === '(') { parenDepth++; prevSigToken = '('; out.push(ch); i++; continue; }
    if (ch === ')') { parenDepth = Math.max(0, parenDepth - 1); prevSigToken = ')'; out.push(ch); i++; continue; }
    if (ch === '[') { bracketDepth++; prevSigToken = '['; out.push(ch); i++; continue; }
    if (ch === ']') { bracketDepth = Math.max(0, bracketDepth - 1); prevSigToken = ']'; out.push(ch); i++; continue; }
    if (ch === '{') { braceDepth++; prevSigToken = '{'; out.push(ch); i++; continue; }
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      if (tplStack.length > 0 && braceDepth === tplStack[tplStack.length - 1]) {
        tplStack.pop();
        const r = scanTemplateChunk(src, i);
        out.push(src.slice(i, r.end));
        i = r.end;
        if (r.opensExpr) {
          tplStack.push(braceDepth);
          braceDepth++;
          prevSigToken = '{';
        } else {
          prevSigToken = 'TPL';
        }
        continue;
      }
      prevSigToken = '}';
      out.push(ch);
      i++;
      continue;
    }

    if (ch === '=' && src[i + 1] === '>') {
      out.push('=>');
      prevSigToken = '=>';
      i += 2;
      continue;
    }

    // Identifiers & top-level ESM keywords
    if (isIdentStart(ch)) {
      const tok = readIdent(src, i);
      const isTopLevel =
        braceDepth === 0 &&
        parenDepth === 0 &&
        bracketDepth === 0 &&
        tplStack.length === 0 &&
        prevSigToken !== '.';

      if (isTopLevel && tok.value === 'import') {
        const afterImp = skipWsAndComments(src, tok.end);
        const nextCh = src[afterImp];
        if (nextCh !== '(' && nextCh !== '.') {
          throw new Error(
            `[build_world3d_file] Static ESM "import" is not supported in ${relPath}; layer modules must be self-contained like scenes (receive THREE, ctx)`
          );
        }
      }

      if (isTopLevel && tok.value === 'export') {
        const p = skipWsAndComments(src, tok.end);

        if (src[p] === '*') {
          throw new Error(`[build_world3d_file] Re-export "export *" is not supported in ${relPath}`);
        }

        if (src[p] === '{') {
          let closeBrace = p + 1;
          while (closeBrace < src.length && src[closeBrace] !== '}') {
            if (src[closeBrace] === '/' && src[closeBrace + 1] === '/') {
              while (closeBrace < src.length && src[closeBrace] !== '\n') closeBrace++;
              continue;
            }
            if (src[closeBrace] === '/' && src[closeBrace + 1] === '*') {
              closeBrace += 2;
              while (closeBrace < src.length && !(src[closeBrace] === '*' && src[closeBrace + 1] === '/')) closeBrace++;
              closeBrace = Math.min(src.length, closeBrace + 2);
              continue;
            }
            closeBrace++;
          }
          const afterClose = skipWsAndComments(src, closeBrace + 1);
          const maybeFrom = readIdent(src, afterClose);
          if (maybeFrom && maybeFrom.value === 'from') {
            throw new Error(`[build_world3d_file] Re-export "export { ... } from ..." is not supported in ${relPath}`);
          }
          let endPos = closeBrace + 1;
          if (src[afterClose] === ';') endPos = afterClose + 1;

          const body = stripComments(src.slice(p + 1, closeBrace));
          for (const rawSpec of body.split(',')) {
            const spec = rawSpec.trim();
            if (!spec) continue;
            const m = spec.match(/^([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/);
            if (!m) {
              throw new Error(`[build_world3d_file] Unsupported export specifier "${spec}" in ${relPath}`);
            }
            const localName = m[1];
            const exportedName = m[2] || m[1];
            exportsMap.set(exportedName, localName);
          }

          out.push(preserveNewlines(src.slice(i, endPos)));
          i = endPos;
          prevSigToken = ';';
          continue;
        }

        const kw = readIdent(src, p);
        if (!kw) {
          throw new Error(`[build_world3d_file] Unexpected syntax after "export" in ${relPath}`);
        }

        if (kw.value === 'default') {
          const p2 = skipWsAndComments(src, kw.end);
          const kw2 = readIdent(src, p2);
          let namedDecl = null;

          if (kw2 && kw2.value === 'async') {
            const p3 = skipWsAndComments(src, kw2.end);
            const kw3 = readIdent(src, p3);
            if (kw3 && kw3.value === 'function') {
              let p4 = skipWsAndComments(src, kw3.end);
              if (src[p4] === '*') p4 = skipWsAndComments(src, p4 + 1);
              const fnName = readIdent(src, p4);
              if (fnName) namedDecl = fnName.value;
            }
          } else if (kw2 && kw2.value === 'function') {
            let p3 = skipWsAndComments(src, kw2.end);
            if (src[p3] === '*') p3 = skipWsAndComments(src, p3 + 1);
            const fnName = readIdent(src, p3);
            if (fnName) namedDecl = fnName.value;
          } else if (kw2 && kw2.value === 'class') {
            const p3 = skipWsAndComments(src, kw2.end);
            const clsName = readIdent(src, p3);
            if (clsName && clsName.value !== 'extends') namedDecl = clsName.value;
          }

          if (namedDecl) {
            exportsMap.set('default', namedDecl);
            out.push(preserveNewlines(src.slice(i, p2)));
            i = p2;
            prevSigToken = ';';
          } else {
            exportsMap.set('default', '__w3dDefaultExport');
            out.push('const __w3dDefaultExport = ' + preserveNewlines(src.slice(i, p2)));
            i = p2;
            prevSigToken = '=';
          }
          continue;
        }

        if (kw.value === 'async') {
          const p2 = skipWsAndComments(src, kw.end);
          const kw2 = readIdent(src, p2);
          if (kw2 && kw2.value === 'function') {
            let p3 = skipWsAndComments(src, kw2.end);
            if (src[p3] === '*') p3 = skipWsAndComments(src, p3 + 1);
            const fnName = readIdent(src, p3);
            if (!fnName) throw new Error(`[build_world3d_file] Missing exported async function name in ${relPath}`);
            exportsMap.set(fnName.value, fnName.value);
            out.push(preserveNewlines(src.slice(i, p)));
            i = p;
            prevSigToken = ';';
            continue;
          }
        }

        if (kw.value === 'function') {
          let p2 = skipWsAndComments(src, kw.end);
          if (src[p2] === '*') p2 = skipWsAndComments(src, p2 + 1);
          const fnName = readIdent(src, p2);
          if (!fnName) throw new Error(`[build_world3d_file] Missing exported function name in ${relPath}`);
          exportsMap.set(fnName.value, fnName.value);
          out.push(preserveNewlines(src.slice(i, p)));
          i = p;
          prevSigToken = ';';
          continue;
        }

        if (kw.value === 'class') {
          const p2 = skipWsAndComments(src, kw.end);
          const clsName = readIdent(src, p2);
          if (!clsName) throw new Error(`[build_world3d_file] Missing exported class name in ${relPath}`);
          exportsMap.set(clsName.value, clsName.value);
          out.push(preserveNewlines(src.slice(i, p)));
          i = p;
          prevSigToken = ';';
          continue;
        }

        if (kw.value === 'const' || kw.value === 'let' || kw.value === 'var') {
          const names = extractDeclaredNames(src, kw.end);
          if (names.length === 0) {
            throw new Error(`[build_world3d_file] Could not parse exported ${kw.value} declaration in ${relPath}`);
          }
          for (const n of names) exportsMap.set(n, n);
          out.push(preserveNewlines(src.slice(i, p)));
          i = p;
          prevSigToken = ';';
          continue;
        }

        throw new Error(`[build_world3d_file] Unsupported export form "export ${kw.value}" in ${relPath}`);
      }

      out.push(tok.value);
      prevSigToken = tok.value;
      i = tok.end;
      continue;
    }

    // Numbers
    if (ch >= '0' && ch <= '9') {
      let end = i + 1;
      while (end < src.length && /[0-9a-fA-FxXoObBn._]/.test(src[end])) end++;
      out.push(src.slice(i, end));
      prevSigToken = 'NUM';
      i = end;
      continue;
    }

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f' || ch === '\v') {
      out.push(ch);
      i++;
      continue;
    }

    out.push(ch);
    prevSigToken = ch;
    i++;
  }

  return {
    code: out.join(''),
    exports: Array.from(exportsMap.entries()),
  };
}

/**
 * Detect optional 3-layer plugins (`far.js`, `near.js`, `props.js`) for a scene
 * and build the classic registration block for `window.__WORLD3D_LAYERS__[id]`.
 */
function buildSceneLayersRegistration(sceneId, layersRootDir) {
  if (!fs.existsSync(layersRootDir)) {
    return { foundLayers: [], snippet: '' };
  }
  const sceneLayerDir = path.join(layersRootDir, sceneId);
  if (!fs.existsSync(sceneLayerDir) || !fs.statSync(sceneLayerDir).isDirectory()) {
    return { foundLayers: [], snippet: '' };
  }

  const foundLayers = [];
  const layerPropChunks = [];

  for (const layerName of LAYER_NAMES) {
    const layerFile = path.join(sceneLayerDir, `${layerName}.js`);
    if (!fs.existsSync(layerFile)) continue;

    const relPath = path.relative(REPO, layerFile);
    const rawSrc = fs.readFileSync(layerFile, 'utf8');
    const { code, exports } = stripLayerEsmExports(rawSrc, relPath);
    const exportPairs = exports.map(([expName, localName]) => `${JSON.stringify(expName)}: ${localName}`).join(', ');

    foundLayers.push(layerName);
    layerPropChunks.push(
      `  ${layerName}: (function(){\n'use strict';\n${code}\nreturn { ${exportPairs} };\n  })()`
    );
  }

  if (foundLayers.length === 0) {
    return { foundLayers: [], snippet: '' };
  }

  const snippet = [
    `global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};`,
    `global.__WORLD3D_LAYERS__[${JSON.stringify(sceneId)}] = {`,
    layerPropChunks.join(',\n'),
    `};`,
  ].join('\n') + '\n';

  return { foundLayers, snippet };
}

/**
 * Generate LF ESM source for `js/world3d/layers/manifest.js` so both HTTP ESM
 * and file:// bundled runtimes auto-discover all refined layer scenes with zero 404s.
 */
function buildLayerManifestSource(enhancedLayerMap, enhancedSceneIds) {
  const entries = enhancedSceneIds.map(
    (id) => `  ${JSON.stringify(id)}: ${JSON.stringify(enhancedLayerMap[id])},`
  );
  const body = entries.length > 0 ? `{\n${entries.join('\n')}\n}` : '{}';
  return (
    `// Auto-generated by tools/build_world3d_file.mjs — do not hand-edit.\n` +
    `export const LAYER_MANIFEST = ${body};\n` +
    `export default LAYER_MANIFEST;\n`
  );
}

function main() {
  const cliArgs = new Set(process.argv.slice(2));
  const dryRun = cliArgs.has('--dry-run');
  const printManifestJson = cliArgs.has('--print-manifest-json');

  const outScenesDir = dryRun
    ? fs.mkdtempSync(path.join(os.tmpdir(), 'world3d-scenes-file-'))
    : SCENES_FILE_DIR;

  const enhancedLayerMap = Object.create(null);
  let totalLayerFiles = 0;

  try {
    fs.mkdirSync(outScenesDir, { recursive: true });

    // 1. Transform all ESM scene modules (+ optional 3-layer plugins) into classic lazy-loaded scripts
    const files = fs.readdirSync(SCENES_DIR).filter((f) => f.endsWith('.js')).sort();
    const knownSceneIds = new Set(files.map((f) => f.slice(0, -3)));

    for (const f of files) {
      const id = f.slice(0, -3);
      const src = fs.readFileSync(path.join(SCENES_DIR, f), 'utf8');
      // Replace top-level ESM exports with local declarations and register onto window.__WORLD3D_SCENES__
      const classicBody = src
        .replace(/\bexport\s+const\s+SCENE_META\b/g, 'const SCENE_META')
        .replace(/\bexport\s+function\s+buildScene\b/g, 'function buildScene')
        .replace(/\bexport\s+default\s+/g, 'const __defaultExport = ');

      const { foundLayers, snippet: layersSnippet } = buildSceneLayersRegistration(id, LAYERS_DIR);
      if (foundLayers.length > 0) {
        enhancedLayerMap[id] = foundLayers;
        totalLayerFiles += foundLayers.length;
      }

      const wrapped =
        `(function(global){\n'use strict';\n${classicBody}\n` +
        `global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);\n` +
        `global.__WORLD3D_SCENES__[${JSON.stringify(id)}] = { SCENE_META: SCENE_META, buildScene: buildScene };\n` +
        `${layersSnippet}` +
        `})(window);\n`;

      const outPath = path.join(outScenesDir, f);
      fs.writeFileSync(outPath, wrapped, 'utf8');
      execFileSync(process.execPath, ['--check', outPath], { stdio: 'pipe' });
    }

    // Warn cleanly if layers/ contains directories that do not match any scene in scenes/
    if (fs.existsSync(LAYERS_DIR)) {
      for (const ent of fs.readdirSync(LAYERS_DIR, { withFileTypes: true })) {
        if (ent.isDirectory() && !knownSceneIds.has(ent.name)) {
          console.warn(`[build_world3d_file] WARN: js/world3d/layers/${ent.name}/ has no matching js/world3d/scenes/${ent.name}.js`);
        }
      }
    }

    const enhancedSceneIds = Object.keys(enhancedLayerMap).sort();
    console.log(
      `[build_world3d_file] ${dryRun ? '[DRY-RUN] ' : ''}Generated & syntax-checked ${files.length} classic lazy scene files` +
      (dryRun ? '' : ' in js/world3d/scenes-file/')
    );

    if (enhancedSceneIds.length > 0) {
      const detail = enhancedSceneIds.map((id) => `${id}(${enhancedLayerMap[id].join(',')})`).join(', ');
      console.log(
        `[build_world3d_file] Embedded 3-layer plugins for ${enhancedSceneIds.length}/${files.length} scenes ` +
        `(${totalLayerFiles} layer files): ${detail}`
      );
    } else {
      console.log('[build_world3d_file] No 3-layer plugins found under js/world3d/layers/ (smooth zero-layer pass)');
    }
    console.log(`[build_world3d_file] ENHANCED_LAYER_SCENES = ${JSON.stringify(enhancedSceneIds)}`);

    if (printManifestJson) {
      console.log(JSON.stringify({
        ENHANCED_LAYER_SCENES: enhancedSceneIds,
        LAYER_MANIFEST: enhancedLayerMap,
      }, null, 2));
    }

    const manifestSrc = buildLayerManifestSource(enhancedLayerMap, enhancedSceneIds);
    execFileSync(process.execPath, ['--input-type=module', '--check'], {
      input: manifestSrc,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    if (dryRun) {
      console.log('[build_world3d_file] [DRY-RUN] Syntax-checked generated layers/manifest.js; skipped esbuild bundle & repo writes.');
      return;
    }

    // 2. Auto-write ESM layer manifest BEFORE esbuild so both HTTP ESM & file:// IIFE share it
    fs.mkdirSync(LAYERS_DIR, { recursive: true });
    fs.writeFileSync(LAYER_MANIFEST_FILE, manifestSrc, 'utf8');
    console.log(
      `[build_world3d_file] Generated & syntax-checked ${path.relative(REPO, LAYER_MANIFEST_FILE)} ` +
      `(${enhancedSceneIds.length} enhanced scenes)`
    );

    // 3. Bundle WorldStage3D core engine + bridge into classic IIFE via npx -y esbuild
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
      '--external:./layers/*/far.js',
      '--external:./layers/*/near.js',
      '--external:./layers/*/props.js',
      `--outfile=${outBundle}`,
    ], { cwd: REPO, stdio: 'inherit', shell: process.platform === 'win32' });

    // Expose ENHANCED_LAYER_SCENES + per-scene layer manifest onto window for zero-404 loading
    const layerBanner =
      `typeof window!=="undefined"&&(` +
      `window.__WORLD3D_ENHANCED_LAYER_SCENES__=${JSON.stringify(enhancedSceneIds)},` +
      `window.__WORLD3D_LAYER_MANIFEST__=${JSON.stringify(enhancedLayerMap)});\n`;
    const bundleBody = fs.readFileSync(outBundle, 'utf8');
    fs.writeFileSync(outBundle, layerBanner + bundleBody, 'utf8');
    execFileSync(process.execPath, ['--check', outBundle], { stdio: 'pipe' });

    const szKB = Math.round(fs.statSync(outBundle).size / 1024);
    console.log(`[build_world3d_file] Built & syntax-checked ${path.relative(REPO, outBundle)} (${szKB} KB)`);
  } finally {
    if (dryRun && fs.existsSync(outScenesDir)) {
      fs.rmSync(outScenesDir, { recursive: true, force: true });
    }
  }
}

export { stripLayerEsmExports, buildSceneLayersRegistration, buildLayerManifestSource, LAYER_NAMES };

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectRun) {
  main();
}
