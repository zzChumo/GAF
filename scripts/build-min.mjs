#!/usr/bin/env node
/**
 * Build minified distribution files (`*.min.js` and `*.min.css`) for GAF and CUI.
 *
 *   node scripts/build-min.mjs
 *   node scripts/build-min.mjs --esbuild /path/to/esbuild --out dist
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TARGETS = [
  { src: 'gaf/gaf.js', out: 'gaf.min.js', type: 'js' },
  { src: 'gaf/gaf.css', out: 'gaf.min.css', type: 'css' },
  { src: 'cui/cui.js', out: 'cui.min.js', type: 'js' },
  { src: 'cui/cui.css', out: 'cui.min.css', type: 'css' },
];

function argValue(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

function resolveEsbuild(explicit) {
  const candidates = [
    explicit,
    process.env.GAF_ESBUILD,
    '/tmp/gaf-tools/node_modules/.bin/esbuild',
    'esbuild',
  ].filter(Boolean);

  for (const bin of candidates) {
    const res = spawnSync(bin, ['--version'], { encoding: 'utf8' });
    if (res.status === 0) return bin;
  }
  console.error('error: esbuild binary not found (pass --esbuild <path> or set GAF_ESBUILD)');
  process.exit(1);
}

function verifyOutput(filePath, type) {
  const text = fs.readFileSync(filePath, 'utf8');
  if (!text.trim()) {
    throw new Error(`${filePath}: minified output is empty`);
  }
  if (type === 'js') {
    const check = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' });
    if (check.status !== 0) {
      throw new Error(`${filePath}: JS parse failed: ${check.stderr}`);
    }
  } else if (type === 'css') {
    const open = (text.match(/\{/g) || []).length;
    const close = (text.match(/\}/g) || []).length;
    if (open !== close || open === 0) {
      throw new Error(`${filePath}: CSS braces unbalanced (${open} "{" vs ${close} "}")`);
    }
  }
}

const esbuildBin = resolveEsbuild(argValue('--esbuild', null));
const outDir = path.resolve(ROOT, argValue('--out', 'dist'));
fs.mkdirSync(outDir, { recursive: true });

for (const target of TARGETS) {
  const srcPath = path.join(ROOT, target.src);
  const outPath = path.join(outDir, target.out);
  const res = spawnSync(esbuildBin, [srcPath, '--minify', `--outfile=${outPath}`], {
    encoding: 'utf8',
  });
  if (res.status !== 0) {
    console.error(res.stderr || res.stdout);
    process.exit(res.status || 1);
  }
  fs.chmodSync(outPath, 0o644);
  verifyOutput(outPath, target.type);
  const srcBytes = fs.statSync(srcPath).size;
  const outBytes = fs.statSync(outPath).size;
  console.log(`  ok   ${target.out}: ${srcBytes} B -> ${outBytes} B`);
}
