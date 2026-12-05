#!/usr/bin/env node
/**
 * 《转生千金～到了异世界就要悠闲地生活》零依赖资产与静态合规契约校验器
 * 纯 Node 22 ESM，零外部依赖。
 *
 * 用法：
 *   node tools/asset_contract_check.mjs
 *   node tools/asset_contract_check.mjs --strict
 *
 * 校验项：
 *   1. 剧情 / 事件 / 图鉴 / 道具表 / 主程序 / 样式中的 assets/... 与 Music/... 零死链
 *   2. 22 套像素骨骼 (js/sprites/*.js) 内部注册与 index.html / js/sprite-loader.js（若存在）一致
 *   3. desktop/scripts/prepare-dist.mjs 与 install-sillytavern.ps1 运行时目录及入口覆盖完整
 *   4. 静态合规守卫：index.html、game.js、js/*.js 中 HTML 原生 title="..." 与内联事件 on(click|error|load|change|input|keydown)=
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const args = new Set(process.argv.slice(2));
const STRICT = args.has('--strict');

const ASSET_SCAN_FILES = [
  'js/story.js',
  'js/story-vol3.js',
  'js/story-vol4.js',
  'js/events-vol1.js',
  'js/events-vol2a.js',
  'js/events-vol2b.js',
  'js/events-vol3.js',
  'js/vn-ux.js',
  'js/item-art-registry.js',
  'game.js',
  'style.css',
];

const EXPECTED_SPRITE_COUNT = 22;
const CORE_RUNTIME_DIRS = ['css', 'js', 'assets', 'Music'];
const CORE_RUNTIME_FILES = ['index.html', 'game.js', 'style.css'];

const MEDIA_EXT_RE = /\.(?:webp|png|jpe?g|gif|svg|mp3|ogg|wav|json|woff2?|ttf|otf|mp4|webm)$/i;
const DIRECT_ASSET_RE = /(?:\.\/)?(?:assets|Music)\/[^\s'"`<>\\?#{}()]+?(?:\s+[^\s'"`<>\\?#{}()]+?)*\.(?:webp|png|jpe?g|gif|svg|mp3|ogg|wav|json|woff2?|ttf|otf|mp4|webm)(?=[?#\s'"`),;\]]|$)/gi;

const REGEX_PRECEDING_KEYWORDS = new Set([
  'return', 'throw', 'case', 'in', 'instanceof', 'typeof', 'void',
  'delete', 'new', 'do', 'else', 'of', 'yield', 'await',
]);

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function readText(relPath) {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

function isRealFile(relPath) {
  const clean = relPath.replace(/^\.\//, '').replace(/[?#].*$/, '');
  const abs = path.join(REPO_ROOT, clean);
  try {
    return fs.statSync(abs).isFile();
  } catch {
    return false;
  }
}

function isRealDir(relPath) {
  const clean = relPath.replace(/^\.\//, '').replace(/\/+$/, '');
  const abs = path.join(REPO_ROOT, clean);
  try {
    return fs.statSync(abs).isDirectory();
  } catch {
    return false;
  }
}

function countNewlines(str) {
  let n = 0;
  for (let i = 0; i < str.length; i++) {
    if (str.charCodeAt(i) === 10) n++;
  }
  return n;
}

function preserveNewlines(text) {
  return text.replace(/[^\n]/g, ' ');
}

function stripCssComments(src) {
  let out = '';
  let i = 0;
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      out += ch;
      i++;
      while (i < len) {
        const c = src[i];
        out += c;
        i++;
        if (c === '\\' && i < len) {
          out += src[i];
          i++;
        } else if (c === q) {
          break;
        }
      }
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? len : end + 2;
      out += preserveNewlines(src.slice(i, stop));
      i = stop;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

/**
 * 轻量 JS 词法扫描器（零外部依赖）：
 * - 精准剥离单行/多行注释（保持行号 1:1 对齐）
 * - 精准区分正则字面量与除法运算符
 * - 递归处理模板字符串 `${ ... }`，只将字符串与模板静态段送入 HTML 合规检查
 */
function lexJs(src) {
  const len = src.length;
  const strings = []; // { text, startLine, quote }
  const codeChunks = []; // comments replaced by spaces (preserving \n)
  let line = 1;
  let i = 0;
  let canStartRegex = true;
  const templateBraceStack = []; // brace depth for each active template `${...}`

  function readTemplateSegment(startIdx, startLine) {
    let j = startIdx;
    let curLine = startLine;
    let segStart = startIdx;
    while (j < len) {
      const c = src[j];
      if (c === '\\') {
        if (src[j + 1] === '\n') curLine++;
        j += 2;
        continue;
      }
      if (c === '\n') {
        curLine++;
        j++;
        continue;
      }
      if (c === '`') {
        strings.push({ text: src.slice(segStart, j), startLine, quote: '`' });
        codeChunks.push(src.slice(segStart, j + 1));
        return { nextIdx: j + 1, nextLine: curLine, enteredExpr: false };
      }
      if (c === '$' && src[j + 1] === '{') {
        strings.push({ text: src.slice(segStart, j), startLine, quote: '`' });
        codeChunks.push(src.slice(segStart, j + 2));
        return { nextIdx: j + 2, nextLine: curLine, enteredExpr: true };
      }
      j++;
    }
    strings.push({ text: src.slice(segStart, len), startLine, quote: '`' });
    codeChunks.push(src.slice(segStart, len));
    return { nextIdx: len, nextLine: curLine, enteredExpr: false };
  }

  while (i < len) {
    const ch = src[i];
    const next = src[i + 1];

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\f' || ch === '\v') {
      codeChunks.push(ch);
      i++;
      continue;
    }
    if (ch === '\n') {
      codeChunks.push('\n');
      line++;
      i++;
      continue;
    }

    // Line comment
    if (ch === '/' && next === '/') {
      const nl = src.indexOf('\n', i + 2);
      const stop = nl === -1 ? len : nl;
      codeChunks.push(' '.repeat(stop - i));
      i = stop;
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? len : end + 2;
      const slice = src.slice(i, stop);
      line += countNewlines(slice);
      codeChunks.push(preserveNewlines(slice));
      i = stop;
      continue;
    }

    // Single or double quoted string
    if (ch === '"' || ch === "'") {
      const q = ch;
      const strStartLine = line;
      const contentStart = i + 1;
      let j = i + 1;
      while (j < len) {
        const c = src[j];
        if (c === '\\') {
          if (src[j + 1] === '\n') line++;
          j += 2;
          continue;
        }
        if (c === '\n') {
          // Unterminated string guard
          break;
        }
        if (c === q) {
          break;
        }
        j++;
      }
      const endIdx = j < len && src[j] === q ? j + 1 : j;
      strings.push({ text: src.slice(contentStart, j), startLine: strStartLine, quote: q });
      codeChunks.push(src.slice(i, endIdx));
      i = endIdx;
      canStartRegex = false;
      continue;
    }

    // Template literal start
    if (ch === '`') {
      codeChunks.push('`');
      const seg = readTemplateSegment(i + 1, line);
      i = seg.nextIdx;
      line = seg.nextLine;
      if (seg.enteredExpr) {
        templateBraceStack.push(0);
        canStartRegex = true;
      } else {
        canStartRegex = false;
      }
      continue;
    }

    // Braces (handle nested template `${ ... }`)
    if (ch === '{') {
      if (templateBraceStack.length > 0) {
        templateBraceStack[templateBraceStack.length - 1]++;
      }
      codeChunks.push('{');
      i++;
      canStartRegex = true;
      continue;
    }
    if (ch === '}') {
      if (templateBraceStack.length > 0) {
        if (templateBraceStack[templateBraceStack.length - 1] === 0) {
          templateBraceStack.pop();
          codeChunks.push('}');
          const seg = readTemplateSegment(i + 1, line);
          i = seg.nextIdx;
          line = seg.nextLine;
          if (seg.enteredExpr) {
            templateBraceStack.push(0);
            canStartRegex = true;
          } else {
            canStartRegex = false;
          }
          continue;
        }
        templateBraceStack[templateBraceStack.length - 1]--;
      }
      codeChunks.push('}');
      i++;
      canStartRegex = false;
      continue;
    }

    // Regex literal vs division
    if (ch === '/' && canStartRegex) {
      let j = i + 1;
      let inClass = false;
      let closed = false;
      while (j < len) {
        const c = src[j];
        if (c === '\n' || c === '\r') break;
        if (c === '\\') {
          j += 2;
          continue;
        }
        if (c === '[') {
          inClass = true;
          j++;
          continue;
        }
        if (c === ']' && inClass) {
          inClass = false;
          j++;
          continue;
        }
        if (c === '/' && !inClass) {
          closed = true;
          j++;
          while (j < len && /[a-z]/i.test(src[j])) j++;
          break;
        }
        j++;
      }
      if (closed) {
        codeChunks.push(src.slice(i, j));
        i = j;
        canStartRegex = false;
        continue;
      }
      // Fallback: treat as division operator
      codeChunks.push('/');
      i++;
      canStartRegex = true;
      continue;
    }

    // Identifier / keyword
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[A-Za-z0-9_$]/.test(src[j])) j++;
      const word = src.slice(i, j);
      codeChunks.push(word);
      i = j;
      canStartRegex = REGEX_PRECEDING_KEYWORDS.has(word);
      continue;
    }

    // Number
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[0-9a-fA-FxXoObBn._eE]/.test(src[j])) j++;
      codeChunks.push(src.slice(i, j));
      i = j;
      canStartRegex = false;
      continue;
    }

    // Multi-char increment/decrement
    if ((ch === '+' && next === '+') || (ch === '-' && next === '-')) {
      codeChunks.push(ch + next);
      i += 2;
      canStartRegex = false;
      continue;
    }

    // Punctuation / operators
    codeChunks.push(ch);
    i++;
    if (ch === ')' || ch === ']') {
      canStartRegex = false;
    } else if ('(,;:=[!&|^~+-*%<>?'.includes(ch)) {
      canStartRegex = true;
    } else {
      canStartRegex = false;
    }
  }

  return {
    strings,
    codeWithoutComments: codeChunks.join(''),
  };
}

function lineNumberAt(src, index) {
  return countNewlines(src.slice(0, index)) + 1;
}

function getLineText(lines, lineNo) {
  return (lines[lineNo - 1] || '').trim();
}

// =========================================================================
// Check 1: Asset & Music Dead-Link Verification
// =========================================================================
function checkAssetsAndMusic() {
  const missing = [];
  const checkedPaths = new Set();
  let totalRefs = 0;

  function verifyRef(sourceFile, lineNo, rawPath) {
    const clean = rawPath.trim().replace(/^\.\//, '').replace(/[?#].*$/, '');
    if (!clean || clean.includes('${')) return;
    totalRefs++;
    checkedPaths.add(clean);
    if (!isRealFile(clean)) {
      missing.push({ file: sourceFile, line: lineNo, ref: clean });
    }
  }

  for (const relFile of ASSET_SCAN_FILES) {
    if (!isRealFile(relFile)) {
      missing.push({ file: relFile, line: 1, ref: relFile + ' (扫描目标文件缺失)' });
      continue;
    }
    const raw = readText(relFile);

    if (relFile.endsWith('.css')) {
      const stripped = stripCssComments(raw);
      const urlRe = /url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi;
      let m;
      while ((m = urlRe.exec(stripped)) !== null) {
        const ref = m[2].trim();
        if (/^(?:\.\/)?(?:assets|Music)\//i.test(ref)) {
          verifyRef(relFile, lineNumberAt(stripped, m.index), ref);
        }
      }
      continue;
    }

    const { strings, codeWithoutComments } = lexJs(raw);

    // 1a. Direct assets/... or Music/... paths inside string/template tokens
    for (const tok of strings) {
      if (tok.text.includes('${')) continue;
      DIRECT_ASSET_RE.lastIndex = 0;
      let m;
      while ((m = DIRECT_ASSET_RE.exec(tok.text)) !== null) {
        const lineNo = tok.startLine + countNewlines(tok.text.slice(0, m.index));
        verifyRef(relFile, lineNo, m[0]);
      }
    }

    // 1b. Indirect cg: 'xxx.webp' fields in story/events/game scripts
    const cgPropRe = /\bcg\s*:\s*(['"])([^'"]+\.(?:webp|png|jpe?g|gif|svg))\1/gi;
    let m;
    while ((m = cgPropRe.exec(codeWithoutComments)) !== null) {
      const cgVal = m[2].trim();
      const resolved = /^(?:\.\/)?assets\//i.test(cgVal) ? cgVal : 'assets/cg/' + cgVal;
      verifyRef(relFile, lineNumberAt(codeWithoutComments, m.index), resolved);
    }

    // 1c. Indirect CG_GALLERY_CATALOG file: 'xxx.webp' in js/vn-ux.js
    if (relFile === 'js/vn-ux.js') {
      const filePropRe = /\bfile\s*:\s*(['"])([^'"]+\.(?:webp|png|jpe?g|gif|svg))\1/gi;
      while ((m = filePropRe.exec(codeWithoutComments)) !== null) {
        const val = m[2].trim();
        const resolved = /^(?:\.\/)?assets\//i.test(val) ? val : 'assets/cg/' + val;
        verifyRef(relFile, lineNumberAt(codeWithoutComments, m.index), resolved);
      }
    }

    // 1d. Indirect BASE_PATH + 'xxx.webp' in js/item-art-registry.js
    if (relFile === 'js/item-art-registry.js') {
      const itemRe = /\bBASE_PATH\s*\+\s*(['"])([^'"]+)\1/g;
      while ((m = itemRe.exec(codeWithoutComments)) !== null) {
        const val = m[2].trim();
        if (MEDIA_EXT_RE.test(val)) {
          verifyRef(relFile, lineNumberAt(codeWithoutComments, m.index), 'assets/items/' + val);
        }
      }
    }
  }

  // 1e. Local src/href references in index.html
  if (isRealFile('index.html')) {
    const html = readText('index.html').replace(/<!--[\s\S]*?-->/g, preserveNewlines);
    const attrRe = /\b(?:src|href)\s*=\s*(['"])([^'"]+)\1/gi;
    let m;
    while ((m = attrRe.exec(html)) !== null) {
      const ref = m[2].trim();
      if (!ref || /^(?:https?:|data:|mailto:|javascript:|#)/i.test(ref)) continue;
      verifyRef('index.html', lineNumberAt(html, m.index), ref);
    }
  }

  return {
    ok: missing.length === 0,
    totalRefs,
    uniquePaths: checkedPaths.size,
    missing,
  };
}

// =========================================================================
// Check 2: 22 Sprite Skeleton Registrations
// =========================================================================
function checkSpriteRegistrations() {
  const issues = [];
  const spritesDir = path.join(REPO_ROOT, 'js', 'sprites');
  if (!isRealDir('js/sprites')) {
    return { ok: false, diskCount: 0, loaderPresent: false, issues: ['缺少目录 js/sprites/'] };
  }

  const diskFiles = fs.readdirSync(spritesDir)
    .filter((name) => name.endsWith('.js'))
    .sort();
  const diskIds = diskFiles.map((name) => name.slice(0, -3));
  const diskSet = new Set(diskIds);

  if (diskIds.length !== EXPECTED_SPRITE_COUNT) {
    issues.push(`js/sprites/*.js 数量为 ${diskIds.length}，期望 ${EXPECTED_SPRITE_COUNT}`);
  }

  // Verify each sprite file registers PIXEL_SPRITE_BANK[id] with matching "id"
  for (const id of diskIds) {
    const rel = `js/sprites/${id}.js`;
    const head = readText(rel).slice(0, 600);
    const bankMatch = head.match(/PIXEL_SPRITE_BANK\[(['"])([^'"]+)\1\]/);
    const idMatch = head.match(/"id"\s*:\s*"([^"]+)"/);
    if (!bankMatch || bankMatch[2] !== id) {
      issues.push(`${rel}: PIXEL_SPRITE_BANK 注册键 (${bankMatch ? bankMatch[2] : '缺失'}) 与文件名 ${id} 不一致`);
    }
    if (!idMatch || idMatch[1] !== id) {
      issues.push(`${rel}: 骨骼元数据 id (${idMatch ? idMatch[1] : '缺失'}) 与文件名 ${id} 不一致`);
    }
  }

  // Parse index.html <script src="js/sprites/...">
  const html = isRealFile('index.html')
    ? readText('index.html').replace(/<!--[\s\S]*?-->/g, preserveNewlines)
    : '';
  const htmlSpriteIds = [];
  const htmlScriptRe = /<script\b[^>]*\bsrc\s*=\s*(['"])js\/sprites\/([^'"]+)\.js\1/gi;
  let m;
  while ((m = htmlScriptRe.exec(html)) !== null) {
    htmlSpriteIds.push(m[2]);
  }
  const htmlSpriteSet = new Set(htmlSpriteIds);
  for (const id of htmlSpriteSet) {
    if (!diskSet.has(id)) {
      issues.push(`index.html 引用了不存在的骨骼脚本: js/sprites/${id}.js`);
    }
  }

  const loaderRel = 'js/sprite-loader.js';
  const loaderPresent = isRealFile(loaderRel);
  let loaderIdsCount = 0;

  if (loaderPresent) {
    const loaderRaw = readText(loaderRel);
    const { strings, codeWithoutComments } = lexJs(loaderRaw);
    const explicitPathIds = new Set();
    const quotedSpriteIds = new Set();

    for (const tok of strings) {
      const pathRe = /js\/sprites\/([A-Za-z0-9_-]+)\.js/g;
      let pm;
      while ((pm = pathRe.exec(tok.text)) !== null) {
        explicitPathIds.add(pm[1]);
      }
      const trimmed = tok.text.trim();
      if (diskSet.has(trimmed)) {
        quotedSpriteIds.add(trimmed);
      }
    }

    for (const id of explicitPathIds) {
      if (!diskSet.has(id)) {
        issues.push(`${loaderRel} 引用了不存在的骨骼脚本: js/sprites/${id}.js`);
      }
    }

    const spriteIdsArrMatch = codeWithoutComments.match(/\bSPRITE_IDS\s*=\s*(?:Object\.freeze\s*\(\s*)?\[([\s\S]*?)\]/);
    if (spriteIdsArrMatch) {
      const declared = extractQuotedStrings(spriteIdsArrMatch[1]);
      const declaredSet = new Set(declared);
      loaderIdsCount = declaredSet.size;
      if (declared.length !== declaredSet.size) {
        issues.push(`${loaderRel}: SPRITE_IDS 存在重复项 (${declared.length} 项 vs ${declaredSet.size} 唯一项)`);
      }
      const missingInLoader = diskIds.filter((id) => !declaredSet.has(id));
      const extraInLoader = [...declaredSet].filter((id) => !diskSet.has(id));
      if (missingInLoader.length > 0) {
        issues.push(`${loaderRel}: SPRITE_IDS 遗漏骨骼 (${missingInLoader.length}): ${missingInLoader.join(', ')}`);
      }
      if (extraInLoader.length > 0) {
        issues.push(`${loaderRel}: SPRITE_IDS 包含未知骨骼 (${extraInLoader.length}): ${extraInLoader.join(', ')}`);
      }
    } else {
      const loaderFound = explicitPathIds.size > 0 ? explicitPathIds : quotedSpriteIds;
      loaderIdsCount = loaderFound.size;
      if (loaderFound.size > 0) {
        const missingInLoader = diskIds.filter((id) => !loaderFound.has(id));
        const extraInLoader = [...loaderFound].filter((id) => !diskSet.has(id));
        if (missingInLoader.length > 0) {
          issues.push(`${loaderRel} 遗漏骨骼注册 (${missingInLoader.length}): ${missingInLoader.join(', ')}`);
        }
        if (extraInLoader.length > 0) {
          issues.push(`${loaderRel} 包含未知骨骼 (${extraInLoader.length}): ${extraInLoader.join(', ')}`);
        }
      }
    }

    const priorityArrMatch = codeWithoutComments.match(/\bIDLE_PRIORITY_ORDER\s*=\s*(?:Object\.freeze\s*\(\s*)?\[([\s\S]*?)\]/);
    if (priorityArrMatch) {
      const prio = extractQuotedStrings(priorityArrMatch[1]);
      const prioSet = new Set(prio);
      const missingPrio = diskIds.filter((id) => !prioSet.has(id));
      const extraPrio = [...prioSet].filter((id) => !diskSet.has(id));
      if (missingPrio.length > 0) {
        issues.push(`${loaderRel}: IDLE_PRIORITY_ORDER 遗漏骨骼 (${missingPrio.length}): ${missingPrio.join(', ')}`);
      }
      if (extraPrio.length > 0) {
        issues.push(`${loaderRel}: IDLE_PRIORITY_ORDER 包含未知骨骼 (${extraPrio.length}): ${extraPrio.join(', ')}`);
      }
    }

    // Confirm index.html either loads sprite-loader.js or all 22 sprites directly
    const htmlLoadsLoader = /<script\b[^>]*\bsrc\s*=\s*(['"])js\/sprite-loader\.js\1/i.test(html);
    if (!htmlLoadsLoader && htmlSpriteSet.size !== diskSet.size) {
      issues.push(`检测到 ${loaderRel} 存在，但 index.html 既未引入 js/sprite-loader.js 也未完整引入 22 套骨骼`);
    }
  } else {
    // Without js/sprite-loader.js, index.html must load all 22 sprites 1:1
    const missingInHtml = diskIds.filter((id) => !htmlSpriteSet.has(id));
    if (missingInHtml.length > 0) {
      issues.push(`index.html 遗漏骨骼脚本 (${missingInHtml.length}): ${missingInHtml.join(', ')}`);
    }
    if (htmlSpriteIds.length !== htmlSpriteSet.size) {
      issues.push(`index.html 存在重复引入的骨骼脚本 (${htmlSpriteIds.length} 次引入 vs ${htmlSpriteSet.size} 唯一项)`);
    }
  }

  return {
    ok: issues.length === 0,
    diskCount: diskIds.length,
    htmlSpriteCount: htmlSpriteSet.size,
    loaderPresent,
    loaderIdsCount,
    issues,
  };
}

// =========================================================================
// Check 3: Runtime Directory & Entry Coverage (prepare-dist.mjs & install-sillytavern.ps1)
// =========================================================================
function extractQuotedStrings(block) {
  const out = [];
  const re = /(['"])([^'"]+)\1/g;
  let m;
  while ((m = re.exec(block)) !== null) {
    out.push(m[2]);
  }
  return out;
}

function checkRuntimePackagingCoverage() {
  const issues = [];
  const requiredDirs = new Set(CORE_RUNTIME_DIRS);
  const requiredRootFiles = new Set(CORE_RUNTIME_FILES);

  // Derive additional top-level dirs/files referenced directly by index.html
  if (isRealFile('index.html')) {
    const html = readText('index.html').replace(/<!--[\s\S]*?-->/g, preserveNewlines);
    const refRe = /\b(?:src|href)\s*=\s*(['"])([^'"]+)\1/gi;
    let m;
    while ((m = refRe.exec(html)) !== null) {
      const ref = m[2].trim().replace(/^\.\//, '').replace(/[?#].*$/, '');
      if (!ref || /^(?:https?:|data:|mailto:|javascript:|#)/i.test(ref)) continue;
      if (ref.includes('/')) {
        requiredDirs.add(ref.split('/')[0]);
      } else {
        requiredRootFiles.add(ref);
      }
    }
  }

  for (const dir of requiredDirs) {
    if (!isRealDir(dir)) {
      issues.push(`关键静态运行时目录缺失: ${dir}/`);
    }
  }

  // 3a. desktop/scripts/prepare-dist.mjs
  const prepareRel = 'desktop/scripts/prepare-dist.mjs';
  let prepareDirs = [];
  let prepareFiles = [];
  if (!isRealFile(prepareRel)) {
    issues.push(`缺少桌面装填脚本: ${prepareRel}`);
  } else {
    const { codeWithoutComments } = lexJs(readText(prepareRel));
    const dirsMatch = codeWithoutComments.match(/\bRUNTIME_DIRS\s*=\s*\[([\s\S]*?)\]/);
    const filesMatch = codeWithoutComments.match(/\bRUNTIME_FILES\s*=\s*\[([\s\S]*?)\]/);
    if (!dirsMatch) {
      issues.push(`${prepareRel}: 未找到 RUNTIME_DIRS 定义`);
    } else {
      prepareDirs = extractQuotedStrings(dirsMatch[1]);
      const dirSet = new Set(prepareDirs);
      for (const req of requiredDirs) {
        if (!dirSet.has(req)) {
          issues.push(`${prepareRel}: RUNTIME_DIRS 遗漏关键静态目录 "${req}"`);
        }
      }
      for (const d of prepareDirs) {
        if (!isRealDir(d)) {
          issues.push(`${prepareRel}: RUNTIME_DIRS 包含不存在的目录 "${d}"`);
        }
      }
    }
    if (!filesMatch) {
      issues.push(`${prepareRel}: 未找到 RUNTIME_FILES 定义`);
    } else {
      prepareFiles = extractQuotedStrings(filesMatch[1]);
      const fileSet = new Set(prepareFiles);
      for (const req of requiredRootFiles) {
        if (!fileSet.has(req)) {
          issues.push(`${prepareRel}: RUNTIME_FILES 遗漏核心入口文件 "${req}"`);
        }
      }
      for (const f of prepareFiles) {
        if (f === 'manifest.json') continue;
        if (!isRealFile(f)) {
          issues.push(`${prepareRel}: RUNTIME_FILES 包含不存在的文件 "${f}"`);
        }
      }
    }
  }

  // 3b. install-sillytavern.ps1
  const ps1Rel = 'install-sillytavern.ps1';
  let ps1Dirs = [];
  let ps1Files = [];
  if (!isRealFile(ps1Rel)) {
    issues.push(`缺少 SillyTavern 安装脚本: ${ps1Rel}`);
  } else {
    const ps1 = readText(ps1Rel)
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*#.*$/, ''))
      .join('\n');
    const filesMatch = ps1.match(/\$runtimeFiles\s*=\s*@\(([\s\S]*?)\)/i);
    const dirsMatch = ps1.match(/foreach\s*\(\s*\$\w+\s+in\s+@\(([\s\S]*?)\)\s*\)/i)
      || ps1.match(/\$runtimeDirs\s*=\s*@\(([\s\S]*?)\)/i);

    if (!dirsMatch) {
      issues.push(`${ps1Rel}: 未找到静态目录复制列表`);
    } else {
      ps1Dirs = extractQuotedStrings(dirsMatch[1]);
      const dirSet = new Set(ps1Dirs);
      for (const req of requiredDirs) {
        if (!dirSet.has(req)) {
          issues.push(`${ps1Rel}: 静态目录列表遗漏 "${req}"`);
        }
      }
      for (const d of ps1Dirs) {
        if (!isRealDir(d)) {
          issues.push(`${ps1Rel}: 静态目录列表包含不存在的目录 "${d}"`);
        }
      }
    }

    if (!filesMatch) {
      issues.push(`${ps1Rel}: 未找到 $runtimeFiles 定义`);
    } else {
      ps1Files = extractQuotedStrings(filesMatch[1]);
      const fileSet = new Set(ps1Files);
      for (const req of requiredRootFiles) {
        if (!fileSet.has(req)) {
          issues.push(`${ps1Rel}: $runtimeFiles 遗漏核心入口文件 "${req}"`);
        }
      }
      for (const f of ps1Files) {
        if (!isRealFile(f)) {
          issues.push(`${ps1Rel}: $runtimeFiles 包含不存在的文件 "${f}"`);
        }
      }
    }
  }

  return {
    ok: issues.length === 0,
    requiredDirs: [...requiredDirs],
    prepareDirs,
    ps1Dirs,
    issues,
  };
}

// =========================================================================
// Check 4: Static Compliance Guard (HTML native title= & inline on*=)
// =========================================================================
function checkStaticCompliance() {
  const violations = []; // { kind: 'native-title' | 'inline-event', file, line, match, snippet }

  const HTML_TITLE_ATTR_RE = /(?<![A-Za-z0-9_$\-\[])title\s*=\s*(?:"[^"]*"|'[^']*')/gi;
  const HTML_INLINE_EVT_RE = /(?<![A-Za-z0-9_$\-\[])on(?:click|error|load|change|input|keydown)\s*=\s*(?:"[^"]*"|'[^']*')/gi;

  // For JS string/template tokens (attribute value may be concatenated across expressions)
  const JS_HTML_TITLE_RE = /(?<![A-Za-z0-9_$\-\[])title\s*=\s*(?:\\?["'])/gi;
  const JS_HTML_INLINE_EVT_RE = /(?<![A-Za-z0-9_$\-\[])on(?:click|error|load|change|input|keydown)\s*=\s*(?:\\?["'])/gi;

  // 4a. index.html
  if (isRealFile('index.html')) {
    const rawHtml = readText('index.html');
    const htmlLines = rawHtml.split(/\r?\n/);
    const cleanHtml = rawHtml
      .replace(/<!--[\s\S]*?-->/g, preserveNewlines)
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, preserveNewlines)
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, preserveNewlines);

    const openTagRe = /<([A-Za-z][A-Za-z0-9:-]*)(\s[^<>]*?)?>/g;
    let tagMatch;
    while ((tagMatch = openTagRe.exec(cleanHtml)) !== null) {
      const tagName = tagMatch[1].toLowerCase();
      const attrs = tagMatch[2] || '';
      if (!attrs || tagName === 'title') continue;
      const attrsBaseOffset = tagMatch.index + 1 + tagMatch[1].length;

      HTML_TITLE_ATTR_RE.lastIndex = 0;
      let am;
      while ((am = HTML_TITLE_ATTR_RE.exec(attrs)) !== null) {
        const lineNo = lineNumberAt(cleanHtml, attrsBaseOffset + am.index);
        violations.push({
          kind: 'native-title',
          file: 'index.html',
          line: lineNo,
          match: am[0].slice(0, 60),
          snippet: getLineText(htmlLines, lineNo).slice(0, 120),
        });
      }

      HTML_INLINE_EVT_RE.lastIndex = 0;
      while ((am = HTML_INLINE_EVT_RE.exec(attrs)) !== null) {
        const lineNo = lineNumberAt(cleanHtml, attrsBaseOffset + am.index);
        violations.push({
          kind: 'inline-event',
          file: 'index.html',
          line: lineNo,
          match: am[0].slice(0, 60),
          snippet: getLineText(htmlLines, lineNo).slice(0, 120),
        });
      }
    }
  }

  // 4b. game.js and js/*.js
  const jsFiles = ['game.js'];
  const jsDir = path.join(REPO_ROOT, 'js');
  if (fs.existsSync(jsDir)) {
    const entries = fs.readdirSync(jsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.js'))
      .map((e) => toPosix(path.join('js', e.name)))
      .sort();
    jsFiles.push(...entries);
  }

  for (const relFile of jsFiles) {
    if (!isRealFile(relFile)) continue;
    const raw = readText(relFile);
    const fileLines = raw.split(/\r?\n/);
    const { strings } = lexJs(raw);

    for (const tok of strings) {
      JS_HTML_TITLE_RE.lastIndex = 0;
      let m;
      while ((m = JS_HTML_TITLE_RE.exec(tok.text)) !== null) {
        const lineNo = tok.startLine + countNewlines(tok.text.slice(0, m.index));
        violations.push({
          kind: 'native-title',
          file: relFile,
          line: lineNo,
          match: m[0],
          snippet: getLineText(fileLines, lineNo).slice(0, 120),
        });
      }

      JS_HTML_INLINE_EVT_RE.lastIndex = 0;
      while ((m = JS_HTML_INLINE_EVT_RE.exec(tok.text)) !== null) {
        const lineNo = tok.startLine + countNewlines(tok.text.slice(0, m.index));
        violations.push({
          kind: 'inline-event',
          file: relFile,
          line: lineNo,
          match: m[0],
          snippet: getLineText(fileLines, lineNo).slice(0, 120),
        });
      }
    }
  }

  return {
    ok: violations.length === 0,
    filesScanned: jsFiles.length + 1,
    nativeTitleCount: violations.filter((v) => v.kind === 'native-title').length,
    inlineEventCount: violations.filter((v) => v.kind === 'inline-event').length,
    violations,
  };
}

// =========================================================================
// Main CLI Entry
// =========================================================================
function main() {
  console.log(`=== 《转生千金》资产与静态合规契约校验 (${STRICT ? 'STRICT' : 'STANDARD'}) ===`);

  const c1 = checkAssetsAndMusic();
  console.log(`\n[1/4] 资产与音乐零死链校验: ${c1.ok ? 'PASS' : 'FAIL'} (扫描 ${c1.totalRefs} 处引用 / ${c1.uniquePaths} 个唯一文件)`);
  if (!c1.ok) {
    for (const m of c1.missing) {
      console.log(`  ✗ ${m.file}:${m.line} -> 缺失文件: ${m.ref}`);
    }
  }

  const c2 = checkSpriteRegistrations();
  const loaderNote = c2.loaderPresent
    ? `js/sprite-loader.js 存在 (识别 ${c2.loaderIdsCount} 套)`
    : `js/sprite-loader.js 未启用，已校验 index.html 引入 ${c2.htmlSpriteCount} 套`;
  console.log(`\n[2/4] 22 套像素骨骼注册一致性: ${c2.ok ? 'PASS' : 'FAIL'} (磁盘 ${c2.diskCount} 套；${loaderNote})`);
  if (!c2.ok) {
    for (const issue of c2.issues) {
      console.log(`  ✗ ${issue}`);
    }
  }

  const c3 = checkRuntimePackagingCoverage();
  console.log(`\n[3/4] 运行时目录与入口打包覆盖: ${c3.ok ? 'PASS' : 'FAIL'} (必需目录: ${c3.requiredDirs.join(', ')})`);
  if (!c3.ok) {
    for (const issue of c3.issues) {
      console.log(`  ✗ ${issue}`);
    }
  }

  const c4 = checkStaticCompliance();
  const c4Status = c4.ok ? 'PASS' : (STRICT ? 'FAIL' : 'WARN');
  console.log(
    `\n[4/4] 静态合规守卫 (index.html + game.js + js/*.js 共 ${c4.filesScanned} 文件): ${c4Status} ` +
    `(原生 title=${c4.nativeTitleCount} 处, 内联 on*=${c4.inlineEventCount} 处)`
  );
  if (!c4.ok) {
    for (const v of c4.violations) {
      console.log(`  ${STRICT ? '✗' : '!'} [${v.kind}] ${v.file}:${v.line}  ${v.snippet}`);
    }
  }

  const hardFailed = !c1.ok || !c2.ok || !c3.ok;
  const strictFailed = STRICT && !c4.ok;

  console.log('');
  if (hardFailed || strictFailed) {
    console.log(`❌ 契约校验未通过 (hardFail=${hardFailed}, strictComplianceFail=${strictFailed})`);
    process.exit(1);
  }
  if (!c4.ok) {
    console.log('⚠️ 核心资产与打包契约通过；存在静态合规待清理项（使用 --strict 将以非零退出码拦截）。');
  } else {
    console.log('✅ 全部资产、骨骼、打包与静态合规契约校验通过');
  }
  process.exit(0);
}

main();
