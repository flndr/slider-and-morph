// Stills of one group of the guide's drawings, and whatever the page threw, in Chromium and Firefox.
//   node guide/shoot.mjs <group> [out.png] [--only=a,b] [--theme=light|dark] [--frames=8]
// The picture is Chromium's (the harness page, every drawing at even steps of t, plus a tile-sized still).
// Exit code 1 if either engine threw or logged an error.
import { chromium, firefox } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [group = 'core', out = path.join(here, `.shots/${group}.png`)] = args.filter((a) => !a.startsWith('--'));
const page_ = flags.page; // --page=index: shoot the guide itself instead of the harness
const query = new URLSearchParams({ g: group, ...(flags.only ? { only: flags.only } : {}), ...(flags.theme ? { theme: flags.theme } : {}), ...(flags.frames ? { frames: flags.frames } : {}) });
const url = page_ ? pathToFileURL(path.join(here, `${page_}.html`)).href : `${pathToFileURL(path.join(here, 'harness.html')).href}?${query}`;

let failed = false;
for (const [name, engine] of [['chromium', chromium], ['firefox', firefox]]) {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width: page_ ? 1440 : 1900, height: 1000 }, colorScheme: flags.theme === 'light' ? 'light' : 'dark' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`thrown: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.goto(url);
  if (!page_) await page.waitForSelector('html[data-ready]', { timeout: 10000 });
  await page.waitForTimeout(600);
  if (name === 'chromium') { await page.screenshot({ path: out, fullPage: true }); console.log(`picture: ${out}`); }
  const missing = await page.locator('.mini__missing').allTextContents();
  if (missing.length) errors.push(`not drawn: ${missing.join(' | ')}`);
  console.log(`${name}: ${errors.length ? errors.join('\n  ') : 'nothing thrown'}`);
  if (errors.length) failed = true;
  await browser.close();
}
process.exit(failed ? 1 : 0);
