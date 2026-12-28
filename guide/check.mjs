// The guide itself in Chromium and Firefox: what was thrown, which drawings are missing, sideways overflow, and pictures per part.
//   node guide/check.mjs [outDir] [--theme=light] [--width=1440]
import { chromium, firefox } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const out = args.find((a) => !a.startsWith('--'));
const width = Number(flags.width) || 1440;
const url = pathToFileURL(path.join(here, 'index.html')).href;
let failed = false;
for (const [name, engine] of [['chromium', chromium], ['firefox', firefox]]) {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: flags.theme === 'light' ? 'light' : 'dark' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`thrown: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.goto(url);
  await page.waitForTimeout(800);
  const missing = await page.locator('.mini__missing').allTextContents();
  if (missing.length) errors.push(`not drawn: ${[...new Set(missing)].join(' | ')}`);
  const facts = await page.evaluate(() => ({
    drawings: document.querySelectorAll('.mini[data-demo]').length,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    deadLinks: [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')).filter((h) => !document.getElementById(h.slice(1))),
    dupIds: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((id, i, all) => all.indexOf(id) !== i),
  }));
  // let every drawing play a little: scroll through the page so each comes into view and runs some frames
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 700) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(120); }
  if (facts.overflow > 0) errors.push(`page scrolls sideways by ${facts.overflow}px`);
  if (facts.deadLinks.length) errors.push(`links to nothing: ${facts.deadLinks.join(' ')}`);
  if (facts.dupIds.length) errors.push(`ids twice: ${facts.dupIds.join(' ')}`);
  console.log(`${name} @${width}: ${facts.drawings} drawings; ${errors.length ? errors.join('\n  ') : 'nothing thrown'}`);
  if (errors.length) failed = true;
  if (out && name === (flags.shoot || 'chromium')) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(out, `top-${width}.png`) });
    for (const id of (flags.parts || 'overview,the-slider,the-track,track-effects,the-morph,around-them').split(',')) {
      const el = page.locator(`#${id}`);
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      await el.screenshot({ path: path.join(out, `${id}-${width}.png`) });
    }
    console.log(`pictures in ${out}`);
  }
  await browser.close();
}
process.exit(failed ? 1 : 0);
