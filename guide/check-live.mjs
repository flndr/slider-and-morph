// Every minimal demo of the guide, in Chromium and Firefox, the way a reader meets it: the guide is served over HTTP, each
// "Try it live" button is clicked, the demo runs in the player's iframe, gets a wheel notch and a key, its source is shown,
// and the player is closed. Then every page under live/ alone at a phone's size. Prints what was thrown.
//   node guide/check-live.mjs [--only=card,grid] [--engine=firefox] [--shots=/dir] [--loud]
// A step that does not come back within 20 s is reported as stuck, and the run goes on with a fresh page.
import { chromium, firefox } from 'playwright';
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const flags = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer(async (req, res) => {
  try {
    const full = path.join(here, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const body = await readFile(full);
    res.writeHead(200, { 'content-type': types[path.extname(full)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
async function pages(dir) {
  const out = [];
  for (const e of await readdir(path.join(here, dir), { withFileTypes: true })) {
    if (e.isDirectory()) { if (e.name !== 'lib') out.push(...await pages(`${dir}/${e.name}`)); } else if (e.name.endsWith('.html')) out.push(`${dir}/${e.name}`);
  }
  return out;
}
let failed = false;
const say = (line) => console.log(line);
const within = (ms, work) => Promise.race([work, new Promise((_, no) => setTimeout(() => no(new Error(`stuck for ${ms / 1000} s`)), ms))]);
for (const [name, engine] of [['chromium', chromium], ['firefox', firefox]]) {
  if (flags.engine && flags.engine !== name) continue;
  const browser = await engine.launch();
  let page;
  let errors = [];
  const watch = (p) => {
    p.on('pageerror', (e) => errors.push(`thrown: ${e.message}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(`console: ${m.text()}`); });
    p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errors.push(`${r.status()}: ${r.url().replace(base, '')}`); });
  };
  const open = async () => {
    page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    watch(page);
    await page.goto(`${base}index.html`);
    await page.waitForTimeout(600);
  };
  await open();
  const links = await page.locator('a[data-live]').evaluateAll((all) => all.map((a) => ({ name: a.dataset.live, href: a.getAttribute('href') })));
  let ok = 0;
  for (const [i, link] of links.entries()) {
    if (flags.only && !flags.only.split(',').some((o) => link.href.includes(o))) continue;
    errors = [];
    let at = 'start';
    try { await within(20000, (async () => {
    const a = page.locator('a[data-live]').nth(i);
    await a.scrollIntoViewIfNeeded();
    at = 'click';
    await a.click();
    // the frame's own document, asked directly: a frame locator sometimes lost the frame in Firefox when its address changed
    const loaded = await page.waitForFunction(() => {
      const f = document.querySelector('.player__frame');
      try { return !!(f && f.contentDocument && f.contentDocument.readyState === 'complete' && f.contentDocument.querySelector('.hint')); } catch { return false; }
    }, null, { timeout: 8000 }).then(() => true, () => false);
    if (!loaded) errors.push('the demo did not load in the player, or it has no hint');
    await page.waitForTimeout(500);
    await page.mouse.move(720, 450);
    at = 'wheel';
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(900);
    at = 'key';
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(700);
    if (flags.shots && name === 'chromium') await page.screenshot({ path: path.join(flags.shots, `${link.href.replace(/[/.]/g, '-')}.png`) });
    at = 'source';
    await page.click('#player-source');
    await page.waitForTimeout(250);
    const code = await page.locator('.player__code').first().textContent();
    if (!code || code.length < 200) errors.push('no source shown');
    at = 'close';
    await page.click('#player-close');
    await page.waitForTimeout(100);
    })()); } catch (e) { errors.push(`${e.message.split('\n')[0]} at: ${at}`); await page.close().catch(() => {}); await open(); }
    if (flags.loud) say(`${name} ${link.href} done`);
    if (errors.length) { failed = true; say(`${name} ${link.href}: ${[...new Set(errors)].join(' | ')}`); } else ok++;
  }
  say(`${name}: ${ok} of ${links.length} demos opened in the player with nothing thrown`);
  // every page under live/ alone, at a phone's size
  const phone = await browser.newPage({ viewport: { width: 380, height: 640 }, colorScheme: 'dark' });
  watch(phone);
  let alone = 0; const all = await pages('live');
  for (const file of all) {
    if (flags.only && !flags.only.split(',').some((o) => file.includes(o))) continue;
    errors = [];
    try {
      await within(20000, (async () => {
        await phone.goto(base + file);
        await phone.waitForTimeout(350);
        const wide = await phone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (wide > 1) errors.push(`scrolls sideways by ${wide}px at 380`);
      })());
    } catch (e) { errors.push(e.message.split('\n')[0]); }
    if (errors.length) { failed = true; say(`${name} ${file} @380: ${[...new Set(errors)].join(' | ')}`); } else alone++;
  }
  say(`${name}: ${alone} of ${all.length} pages alone at 380 px with nothing thrown`);
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 8000))]); // Firefox can take its time closing; do not wait for ever
}
server.close();
process.exit(failed ? 1 : 0);
