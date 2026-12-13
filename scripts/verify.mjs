#!/usr/bin/env node
/**
 * Repository checks for GS App Frame.
 *
 *   node scripts/verify.mjs            # static checks (no browser needed)
 *   node scripts/verify.mjs --render   # also run the headless render smoke
 *
 * Static half: CSS brace balance, no `?v=` query strings on local asset URLs, every local
 * asset referenced by the demos exists, HTML tags balance, every script parses.
 *
 * Render half (`--render`): loads both demos at a wide and a narrow viewport in headless
 * Chromium and fails on console errors, missing webfonts, or a pane/FAB state that does not
 * match the documented behaviour. It needs an Electron binary (`GAF_ELECTRON`, default
 * /opt/antigravity-ide) plus xvfb-run, and is opt-in because a full browser start does not
 * belong in every edit loop.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DO_RENDER = process.argv.includes('--render');
const CSS_FILES = ['gaf/gaf.css', 'cui/cui.css', 'V3/demo.css'];
const JS_FILES = ['gaf/gaf.js', 'gaf/ripplet.js', 'cui/cui.js'];
const HTML_FILES = ['V3/Demo.html', 'CUI-V3/index.html'];
const ELECTRON = '/opt/antigravity-ide/antigravity-ide';

const failures = [];
const notes = [];

function fail(message) {
  failures.push(message);
}
function ok(message) {
  notes.push(message);
}
function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

/* ---- static checks ------------------------------------------------------ */

function checkCss() {
  for (const rel of CSS_FILES) {
    const text = read(rel);
    const open = (text.match(/\{/g) || []).length;
    const close = (text.match(/\}/g) || []).length;
    if (open !== close) fail(`${rel}: ${open} "{" vs ${close} "}"`);
    else ok(`${rel}: braces balanced (${open})`);
  }
}

function checkNoVersionQuery() {
  for (const rel of HTML_FILES) {
    const stamped = [...read(rel).matchAll(/\?v=[0-9A-Za-z._-]+/g)].map((m) => m[0]);
    if (stamped.length) {
      fail(`${rel}: unexpected version query ${stamped[0]} on local asset URL`);
    } else {
      ok(`${rel}: no ?v= query parameters`);
    }
  }
}

function checkAssets() {
  for (const rel of HTML_FILES) {
    const html = read(rel);
    const dir = path.dirname(path.join(ROOT, rel));
    for (const m of html.matchAll(/(?:src|href)="([^"?#]+)(?:[?#][^"]*)?"/g)) {
      const ref = m[1];
      if (/^(https?:)?\/\//.test(ref) || /^(#|mailto:|javascript:|tel:)/.test(ref)) continue;
      if (!fs.existsSync(path.resolve(dir, ref))) fail(`${rel}: missing asset ${ref}`);
    }
    ok(`${rel}: relative assets resolve`);
  }
  for (const rel of CSS_FILES) {
    const dir = path.dirname(path.join(ROOT, rel));
    for (const m of read(rel).matchAll(/url\(([^)]+)\)/g)) {
      const ref = m[1].trim().replace(/^['"]|['"]$/g, '');
      if (/^(https?:)?\/\//.test(ref) || ref.startsWith('data:')) continue;
      if (!fs.existsSync(path.resolve(dir, ref))) fail(`${rel}: missing url(${ref})`);
    }
  }
}

const VOID_TAGS = new Set(['meta', 'link', 'br', 'hr', 'img', 'input', 'source', 'area', 'base', 'col', 'embed', 'track', 'wbr']);

function checkHtml() {
  for (const rel of HTML_FILES) {
    const html = read(rel).replace(/<!--[\s\S]*?-->/g, '');
    const stack = [];
    for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g)) {
      const [, closing, rawTag, rest] = m;
      const tag = rawTag.toLowerCase();
      if (VOID_TAGS.has(tag) || rest.trim().endsWith('/')) continue;
      if (!closing) stack.push(tag);
      else if (stack.pop() !== tag) {
        fail(`${rel}: </${tag}> closes the wrong element`);
        break;
      }
    }
    if (stack.length) fail(`${rel}: unclosed <${stack.join('>, <')}>`);
    else ok(`${rel}: tags balance`);
  }
}

function parses(file, label) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) fail(`${label}: ${(result.stderr || '').split('\n')[0]}`);
}

function checkScripts() {
  for (const rel of JS_FILES) {
    parses(path.join(ROOT, rel), rel);
    ok(`${rel}: parses`);
  }
  for (const rel of HTML_FILES) {
    const html = read(rel);
    const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
    inline.forEach((m, i) => {
      if (!m[1].trim()) return;
      const tmp = path.join(os.tmpdir(), `gaf-inline-${process.pid}-${i}.js`);
      fs.writeFileSync(tmp, m[1]);
      parses(tmp, `${rel} inline script #${i + 1}`);
      fs.unlinkSync(tmp);
    });
    ok(`${rel}: ${inline.length} inline script(s) parse`);
  }
}

/* ---- render smoke ------------------------------------------------------- */

const RENDER_SCRIPT = String.raw`
const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

app.on('window-all-closed', () => {});
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-http-cache');
app.commandLine.appendSwitch('disable-dev-shm-usage');

const ROOT = process.env.GAF_ROOT;
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript',
               '.png': 'image/png', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROBE = \`(() => {
  const display = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : 'missing'; };
  const span = document.querySelector('ul.top a.top > span, #topul a.top > span');
  return {
    tab: document.documentElement.getAttribute('data-tab'),
    message: display('#message'), people: display('#people'), settings: display('#settings'),
    firstBottomItem: display('#message-icon'),
    fab: getComputedStyle(document.getElementById('add-icon')).bottom,
    fonts: [document.fonts.check('24px "Material Icons"'), document.fonts.check('23px "Google Sans"')],
    titleSpanHeight: span ? +span.getBoundingClientRect().height.toFixed(2) : null,
    titleFontSize: span ? parseFloat(getComputedStyle(span).fontSize) : null
  };
})()\`;

async function open(base, page, width, height) {
  const win = new BrowserWindow({ width, height, useContentSize: true, show: true, frame: false,
    webPreferences: { contextIsolation: true } });
  const errors = [];
  win.webContents.on('console-message', (_, level, message) => { if (level >= 2) errors.push(message); });
  await win.loadURL(base + page);
  await win.webContents.executeJavaScript('document.fonts.ready.then(() => true)');
  await sleep(400);
  return { win, errors };
}

app.whenReady().then(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const results = {};

  const wide = await open(base, '/CUI-V3/index.html', 1280, 800);
  results.wideInit = await wide.win.webContents.executeJavaScript(PROBE);
  results.wideErrors = wide.errors;
  await wide.win.webContents.executeJavaScript("document.getElementById('settings-icon').click()");
  await sleep(400);
  results.wideSettings = await wide.win.webContents.executeJavaScript(PROBE);

  const narrow = await open(base, '/CUI-V3/index.html', 390, 844);
  results.narrowInit = await narrow.win.webContents.executeJavaScript(PROBE);
  results.narrowErrors = narrow.errors;
  await narrow.win.webContents.executeJavaScript("document.getElementById('people-icon').click()");
  await sleep(400);
  results.narrowPeople = await narrow.win.webContents.executeJavaScript(PROBE);

  const v3 = await open(base, '/V3/Demo.html', 1280, 800);
  results.v3Init = await v3.win.webContents.executeJavaScript(PROBE);
  results.v3Errors = v3.errors;

  const shot = await wide.win.webContents.capturePage();
  fs.writeFileSync(path.join(os.tmpdir(), 'gaf-verify.png'), shot.toPNG());

  console.log(JSON.stringify(results));
  server.close();
  app.quit();
});
`;

function electronBinary() {
  if (process.env.GAF_ELECTRON) return process.env.GAF_ELECTRON;
  return fs.existsSync(ELECTRON) ? ELECTRON : null;
}

/* Electron takes an app directory as its first non-flag argument, so the run needs
   nothing more than a temp folder holding package.json and main.js. */
function electronHarness() {
  const dir = path.join(os.tmpdir(), 'gaf-electron-harness');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'),
    JSON.stringify({ name: 'gaf-verify', main: 'main.js' }));
  fs.writeFileSync(path.join(dir, 'main.js'), RENDER_SCRIPT);
  return dir;
}

function checkRender() {
  const binary = electronBinary();
  if (!binary) {
    ok('render smoke skipped: no Electron binary (set GAF_ELECTRON)');
    return;
  }
  const appDir = electronHarness();
  if (spawnSync('which', ['xvfb-run']).status !== 0) {
    ok('render smoke skipped: xvfb-run not available');
    return;
  }
  const args = ['-a', '-s', '-screen 0 2000x1400x24', binary, appDir,
                '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'];
  const run = spawnSync('xvfb-run', args, {
    encoding: 'utf8',
    timeout: 120000,
    env: { ...process.env, GAF_ROOT: ROOT },
  });
  const line = (run.stdout || '').split('\n').find((l) => l.trim().startsWith('{'));
  if (!line) {
    fail(`render smoke produced no result: ${(run.stderr || '').split('\n').slice(-3).join(' ')}`);
    return;
  }
  const r = JSON.parse(line);

  for (const [label, errors] of [['CUI wide', r.wideErrors], ['CUI narrow', r.narrowErrors], ['V3', r.v3Errors]]) {
    if (errors.length) fail(`${label}: console errors: ${errors[0]}`);
  }
  if (!r.wideInit.fonts.every(Boolean)) fail('render: webfonts did not load (Material Icons / Google Sans)');

  const wide = r.wideInit;
  if (wide.message !== 'block' || wide.people !== 'block' || wide.settings !== 'none')
    fail(`render: wide first paint is ${wide.message}/${wide.people}/${wide.settings}, expected block/block/none`);
  if (wide.firstBottomItem !== 'none')
    fail(`render: wide first bottom item is ${wide.firstBottomItem}, expected none`);
  if (r.wideSettings.settings !== 'block' || r.wideSettings.people !== 'none' || r.wideSettings.message !== 'block')
    fail(`render: wide settings tab is ${r.wideSettings.message}/${r.wideSettings.people}/${r.wideSettings.settings}`);

  const narrow = r.narrowInit;
  if (narrow.message !== 'block' || narrow.people !== 'none' || narrow.settings !== 'none')
    fail(`render: narrow first paint is ${narrow.message}/${narrow.people}/${narrow.settings}, expected block/none/none`);
  if (narrow.firstBottomItem !== 'inline-block')
    fail(`render: narrow first bottom item is ${narrow.firstBottomItem}, expected inline-block`);
  if (narrow.fab !== '85px') fail(`render: narrow first-paint composer button is ${narrow.fab}, expected 85px`);
  if (r.narrowPeople.people !== 'block' || r.narrowPeople.message !== 'none')
    fail(`render: narrow people tab is ${r.narrowPeople.message}/${r.narrowPeople.people}`);
  if (r.narrowPeople.fab !== '85px') fail('render: narrow people tab should keep the composer button at 85px');

  for (const [label, state] of [['CUI', wide], ['V3', r.v3Init]]) {
    if (state.titleSpanHeight === null) fail(`render: ${label} top-bar title has no <span>`);
    else if (!(state.titleSpanHeight < state.titleFontSize))
      fail(`render: ${label} title line box is ${state.titleSpanHeight}px, text-box trim is not applied`);
  }
  if (!failures.length) ok('render smoke: layout, fonts and tab state all match the documented behaviour');
}

/* ---- run ---------------------------------------------------------------- */

checkCss();
checkNoVersionQuery();
checkAssets();
checkHtml();
checkScripts();
if (DO_RENDER) checkRender();

for (const note of notes) console.log(`  ok   ${note}`);
for (const problem of failures) console.log(`  FAIL ${problem}`);
console.log(failures.length ? `\n${failures.length} check(s) failed` : `\nall checks passed`);
process.exit(failures.length ? 1 : 0);
