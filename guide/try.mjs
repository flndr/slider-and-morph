// Try one of the guide's minimal demos (guide/live/) in a real browser: serves guide/ on a free port, opens the page, does
// what --do says, and prints what was thrown. Pictures are Chromium's.
//   node guide/try.mjs live/slider.html [--do="wheel:120,wait:900,shot,key:ArrowDown,wait:900,shot"] [--out=/path/prefix]
//                                       [--size=1100x650] [--engine=chromium|firefox|both] [--eval="js returning a value"]
// Actions: wheel:<dy>[:<dx>] (one wheel event), key:<Key>, click:<css selector>, hover:<css>, drag:<x1>:<y1>:<x2>:<y2>[:ms]
// (mouse, fractions of the window), swipe:… (the same with a finger, Chromium only), wait:<ms>, shot (out-N.png),
// eval:<js> (prints the result), goto:<path>. Exit code 1 if anything was thrown or logged as an error.
import { chromium, firefox } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), ''] : [a.slice(2, i), a.slice(i + 1)]; }));
const file = args.find((a) => !a.startsWith('--')) || 'live/slider.html';
const [w, h] = (flags.size || '1100x650').split('x').map(Number);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const full = path.join(here, p);
    if (!full.startsWith(here)) throw new Error('outside');
    const body = await readFile(full);
    res.writeHead(200, { 'content-type': types[path.extname(full)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const engines = { chromium, firefox };
const names = flags.engine === 'both' ? ['chromium', 'firefox'] : [flags.engine || 'chromium'];
let failed = false;
for (const name of names) {
  const browser = await engines[name].launch();
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: name === 'chromium' && /swipe:/.test(flags.do || ''), colorScheme: 'dark' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`thrown: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => { if (!/fonts\.g/.test(r.url())) errors.push(`failed: ${r.url()}`); });
  page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errors.push(`${r.status()}: ${r.url()}`); });
  await page.goto(base + file);
  await page.waitForTimeout(400);
  await page.mouse.move(w / 2, h / 2);
  let shots = 0;
  for (const step of (flags.do || 'shot').split(',').filter(Boolean)) {
    const i = step.indexOf(':');
    const [act, rest] = i < 0 ? [step, ''] : [step.slice(0, i), step.slice(i + 1)];
    const n = rest.split(':');
    if (act === 'wheel') await page.mouse.wheel(Number(n[1] || 0), Number(n[0]));
    else if (act === 'key') await page.keyboard.press(rest);
    else if (act === 'click') await page.click(rest);
    else if (act === 'hover') await page.hover(rest);
    else if (act === 'wait') await page.waitForTimeout(Number(rest));
    else if (act === 'goto') { await page.goto(base + rest); await page.waitForTimeout(400); }
    else if (act === 'eval') console.log(`${name} eval:`, JSON.stringify(await page.evaluate(rest)));
    else if (act === 'drag') {
      const [x1, y1, x2, y2, ms = 400] = n.map(Number);
      await page.mouse.move(x1 * w, y1 * h); await page.mouse.down();
      for (let k = 1; k <= 10; k++) { await page.mouse.move((x1 + (x2 - x1) * k / 10) * w, (y1 + (y2 - y1) * k / 10) * h); await page.waitForTimeout(ms / 10); }
      await page.mouse.up();
    } else if (act === 'swipe') {
      const [x1, y1, x2, y2, ms = 300] = n.map(Number);
      const cdp = await context.newCDPSession(page);
      const pt = (k) => [{ x: (x1 + (x2 - x1) * k) * w, y: (y1 + (y2 - y1) * k) * h }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(0) });
      for (let k = 1; k <= 10; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(k / 10) }); await page.waitForTimeout(ms / 10); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else if (act === 'shot') {
      if (name === 'chromium' || names.length === 1) { const f = `${flags.out || path.join(here, '.shots', path.basename(file, '.html'))}-${shots++}.png`; await page.screenshot({ path: f }); console.log(`picture: ${f}`); }
    } else console.log(`unknown action: ${step}`);
  }
  if (flags.eval) console.log(`${name} eval:`, JSON.stringify(await page.evaluate(flags.eval)));
  console.log(`${name}: ${errors.length ? errors.join('\n  ') : 'nothing thrown'}`);
  if (errors.length) failed = true;
  await browser.close();
}
server.close();
process.exit(failed ? 1 : 0);
