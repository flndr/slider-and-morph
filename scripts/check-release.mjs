// The release files, used the way a site uses them: packed, installed by name into an empty project, type-checked from a
// TypeScript file, bundled, and run in Chromium and Firefox (one wheel notch moves one screen; a tile lifts into its page).
//   node scripts/check-release.mjs
import { build } from 'esbuild';
import { chromium, firefox } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
execFileSync('node', [path.join(root, 'scripts', 'release.mjs')], { stdio: 'inherit' });
const release = path.join(root, 'release');
const version = (p) => JSON.parse(execFileSync('node', ['-p', `JSON.stringify(require('${path.join(root, 'packages', p, 'package.json')}').version)`], { encoding: 'utf8' }));
const files = ['slider', 'morph'].map((p) => path.join(release, `flndr-${p}-${version(p)}.tgz`));

const dir = await mkdtemp(path.join(os.tmpdir(), 'release-check-'));
let failed = false;
try {
  await writeFile(path.join(dir, 'package.json'), JSON.stringify({ name: 'consumer', private: true, type: 'module' }));
  execFileSync('npm', ['install', '--no-audit', '--no-fund', '--silent', ...files], { cwd: dir, stdio: 'inherit' });
  const got = (await readdir(path.join(dir, 'node_modules', '@flndr'))).sort().join(', ');
  console.log(`installed: ${got}`);

  // 1. the types, as a site's TypeScript sees them
  await writeFile(path.join(dir, 'use.ts'), `
import { slider, type Slider, type Options } from '@flndr/slider';
import { tracks } from '@flndr/slider/track';
import { morph, reveal, type Morph, type Transition } from '@flndr/morph';
import { gallery, lift, dive } from '@flndr/morph/gallery';
const options: Options = { hash: false, progress: true };
const deck: Slider = slider(document.querySelector('main')!, options);
tracks(document, 'step');
const m: Morph = morph({ transitions: { lift, dive } satisfies Record<string, Transition> });
for (const el of document.querySelectorAll<HTMLElement>('[data-gallery]')) gallery(el);
Object.assign(window, { deck, m, reveal });
`);
  await writeFile(path.join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', strict: true, noEmit: true, lib: ['ES2022', 'DOM', 'DOM.Iterable'], skipLibCheck: false }, include: ['use.ts'] }));
  execFileSync(path.join(root, 'node_modules', '.bin', 'tsc'), ['-p', dir], { stdio: 'inherit' });
  console.log('types: a TypeScript file that imports both packages by name checks clean');

  // 2. bundled as a site would, CSS included
  await mkdir(path.join(dir, 'site', 'work'), { recursive: true });
  await writeFile(path.join(dir, 'entry.js'), `import './use.ts'; import '@flndr/slider/track.css'; import '@flndr/morph/gallery.css';`);
  await build({ entryPoints: [path.join(dir, 'entry.js')], outdir: path.join(dir, 'site'), bundle: true, format: 'esm', target: 'es2020', logLevel: 'error' });
  const cover = (word, colour) => `<header class="cover" style="background:${colour}"><h1>${word}</h1></header>`;
  const page = (main) => `<!doctype html><meta charset="utf-8"><title>consumer</title><link rel="stylesheet" href="/entry.css">
<style>html,body{margin:0} section,.cover{height:100svh;display:grid;place-items:center;font:600 12vw sans-serif} [data-tile]{display:block;width:40vw}</style>
<main>${main}</main><script type="module" src="/entry.js"></script>`;
  await writeFile(path.join(dir, 'site', 'index.html'), page(`
<section data-slider-section id="one">One</section>
<section data-slider-section id="two"><div data-gallery="grid"><a data-tile="atlas" data-morph="lift" href="/work/atlas.html"><span data-tile-view><span data-tile-cover>${cover('Atlas', '#00e0b8')}</span></span>Atlas</a></div></section>
<section data-slider-section id="three">Three</section>`));
  await writeFile(path.join(dir, 'site', 'work', 'atlas.html'), page(`<div data-cover>${cover('Atlas', '#00e0b8')}</div><p id="text">The page of Atlas.</p>`).replace('<meta charset="utf-8">', '<meta charset="utf-8"><link rel="up" href="/index.html">'));

  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
  const server = http.createServer(async (req, res) => {
    try { const f = path.join(dir, 'site', decodeURIComponent(new URL(req.url, 'http://x').pathname)); const b = await readFile(f); res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const [name, engine] of [['chromium', chromium], ['firefox', firefox]]) {
    const browser = await engine.launch();
    const p = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    const thrown = [];
    p.on('pageerror', (e) => thrown.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) thrown.push(m.text()); });
    await p.goto(`${base}/index.html`);
    await p.waitForFunction(() => 'deck' in window);
    await p.mouse.move(500, 350); await p.mouse.wheel(0, 120); await p.waitForTimeout(1200);
    const y = await p.evaluate(() => Math.round(scrollY));
    const layout = await p.evaluate(() => document.querySelector('[data-gallery]').getAttribute('data-gallery-layout'));
    await p.click('[data-tile]'); await p.waitForFunction(() => location.pathname.endsWith('/work/atlas.html') && !document.documentElement.hasAttribute('data-morph-busy'), null, { timeout: 8000 });
    const swapped = await p.evaluate(() => !!document.querySelector('#text') && !!performance.getEntriesByType('navigation')[0] && performance.getEntriesByType('navigation').length === 1);
    await p.keyboard.press('Escape'); await p.waitForFunction(() => location.pathname.endsWith('/index.html') && !document.documentElement.hasAttribute('data-morph-busy'), null, { timeout: 8000 });
    const ok = y === 700 && layout === 'grid' && swapped && !thrown.length;
    if (!ok) failed = true;
    console.log(`${name}: one notch moved ${y} px of 700; gallery layout ${layout}; the tile opened its page ${swapped ? 'in place' : 'NOT in place'}; Escape came back; ${thrown.length ? `thrown: ${thrown.join(' | ')}` : 'nothing thrown'}`);
    await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 8000))]);
  }
  server.close();
} finally { await rm(dir, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
