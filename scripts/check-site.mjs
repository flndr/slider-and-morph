// The built site (dist/site), visited: the guide's page and every page of both demos in Chromium and Firefox. Reports what
// was thrown, every link that leaves the site, and every link inside it that leads nowhere.
//   node scripts/check-site.mjs [--no-build] [--under=/slider-and-morph/]
// --under serves the site in a folder of the host, as GitHub Pages does for a repository; everything outside it is not found.
import { chromium, firefox } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readdir, readFile, stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'dist', 'site');
if (!process.argv.includes('--no-build')) execFileSync('node', [path.join(root, 'scripts', 'build-site.mjs')], { stdio: 'inherit' });
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const under = (process.argv.find((a) => a.startsWith('--under='))?.slice(8) ?? '/').replace(/^\/?/, '/').replace(/\/?$/, '/');
const server = http.createServer(async (req, res) => {
  try { const at = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (!at.startsWith(under)) throw new Error('outside the folder'); const f = path.join(site, at.slice(under.length)); if ((await stat(f)).isDirectory()) throw new Error('a folder'); const b = await readFile(f); res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}${under}`;
const pages = async (dir) => { const out = []; for (const e of await readdir(path.join(site, dir), { withFileTypes: true })) { const p = dir ? `${dir}/${e.name}` : e.name; if (e.isDirectory()) { if (e.name !== 'assets' && e.name !== 'fonts') out.push(...await pages(p)); } else if (e.name.endsWith('.html')) out.push(p); } return out; };
const visit = ['index.html', ...await pages('slider'), ...await pages('morph')];
const exists = new Map();
const there = async (url) => { const u = url.split('#')[0].split('?')[0]; if (!exists.has(u)) exists.set(u, (await fetch(u, { method: 'GET' })).status === 200); return exists.get(u); };
let failed = false;
for (const [name, engine] of [['chromium', chromium], ['firefox', firefox]]) {
  const browser = await engine.launch();
  let bad = 0, links = 0;
  for (const p of visit) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const problems = [];
    page.on('pageerror', (e) => problems.push(`thrown: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) problems.push(`console: ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) problems.push(`${r.status()}: ${r.url().replace(base, '')}`); });
    await page.goto(base + p); await page.waitForTimeout(500);
    const hrefs = await page.evaluate(() => [...document.querySelectorAll('a[href], iframe[src]')].map((a) => a.href || a.src));
    for (const h of new Set(hrefs)) {
      links++;
      if (!h.startsWith('http')) continue;
      if (!h.startsWith(base)) problems.push(`leaves the site: ${h}`);
      else if (!(await there(h))) problems.push(`leads nowhere: ${h.replace(base, '')}`);
    }
    if (problems.length) { bad++; failed = true; console.log(`${name} ${p}: ${[...new Set(problems)].join(' | ')}`); }
    await page.close();
  }
  console.log(`${name}: ${visit.length - bad} of ${visit.length} pages with nothing thrown, no link leaving the site and none leading nowhere (${links} links followed)`);
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 8000))]);
}
server.close();
process.exit(failed ? 1 : 0);
