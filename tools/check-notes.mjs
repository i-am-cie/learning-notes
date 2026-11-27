#!/usr/bin/env node
/**
 * Zero-dependency static check for the notes repository.
 *
 * Checks every Markdown file under the repository root:
 *   - relative links point to an existing file or directory
 *   - code fences (```) are closed in pairs
 *   - each note (except README.md) has exactly one level-1 heading
 *   - every note is referenced from the README.md index
 *
 * Usage: node tools/check-notes.mjs
 * Exit code 1 if any error is found; warnings do not fail the run.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readmePath = path.join(root, 'README.md');

const errors = [];
const warnings = [];

const SKIP_LINK = /^(https?:|mailto:|data:|blob:|tel:|\/\/|#)/;
const LINK_RE = /\[[^\]]*\]\(([^)]+)\)/g;

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      out.push(full);
    }
  }
  return out;
}

function normalizeTarget(raw) {
  let t = raw.trim();
  const hashIdx = t.indexOf('#');
  if (hashIdx !== -1) t = t.slice(0, hashIdx);
  const qIdx = t.indexOf('?');
  if (qIdx !== -1) t = t.slice(0, qIdx);
  return t;
}

function checkLink(mdPath, raw) {
  if (SKIP_LINK.test(raw.trim())) return;
  const target = normalizeTarget(raw);
  if (!target) return;
  const resolved = path.resolve(path.dirname(mdPath), decodeURIComponent(target));
  if (!fs.existsSync(resolved)) {
    errors.push(`${path.relative(root, mdPath)}: broken link -> ${raw}`);
  }
}

const mdFiles = walk(root);

for (const file of mdFiles) {
  const rel = path.relative(root, file);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  let inFence = false;
  let fenceMarker = null;
  let h1Count = 0;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      if (!inFence) {
        inFence = true;
        fenceMarker = line.trim();
      } else {
        inFence = false;
        fenceMarker = null;
      }
      continue;
    }
    if (inFence) continue;

    if (/^#\s+\S/.test(line)) h1Count++;

    let m;
    LINK_RE.lastIndex = 0;
    while ((m = LINK_RE.exec(line)) !== null) {
      checkLink(file, m[1]);
    }
  }

  if (inFence) {
    errors.push(`${rel}: unclosed code fence opened with \`${fenceMarker}\``);
  }
  if (file !== readmePath && h1Count === 0) {
    errors.push(`${rel}: missing a level-1 heading (# title)`);
  }
  if (h1Count > 1) {
    warnings.push(`${rel}: ${h1Count} level-1 headings (expected one)`);
  }
}

// Index consistency: every note should be reachable from README.md.
if (fs.existsSync(readmePath)) {
  const readme = fs.readFileSync(readmePath, 'utf8');
  const referenced = new Set();
  let m;
  LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(readme)) !== null) {
    if (SKIP_LINK.test(m[1].trim())) continue;
    const target = normalizeTarget(m[1]);
    if (target) {
      referenced.add(path.resolve(path.dirname(readmePath), decodeURIComponent(target)));
    }
  }
  for (const file of mdFiles) {
    if (file === readmePath) continue;
    if (!referenced.has(file)) {
      warnings.push(`${path.relative(root, file)}: not linked from README.md index`);
    }
  }
}

console.log(`${mdFiles.length} note(s) checked: ${errors.length} error(s), ${warnings.length} warning(s).`);
for (const w of warnings) console.log(`  warning: ${w}`);
for (const e of errors) console.log(`  error: ${e}`);

process.exit(errors.length ? 1 : 0);
