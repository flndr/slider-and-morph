// One site of everything: the guide at its root, the slider's demos in slider/, the morph's in morph/. Every link between
// the three is relative, so the folder works wherever it is put: on a host, in a sub-folder, as an artifact's files.
//   node scripts/build-site.mjs        (npm run site)        → dist/site
//   node scripts/build-site.mjs --noindex   every page asks search engines to stay out (the deploy does this while the
//                                           site is a demo; a robots.txt would not count in a folder of a host)
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist', 'site');
for (const p of ['slider', 'morph']) execFileSync('npx', ['vite', 'build', '--logLevel', 'warn'], { cwd: path.join(root, 'packages', p), stdio: 'inherit' });
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
// the guide: its pages, not its tools
await cp(path.join(root, 'guide'), out, { recursive: true, filter: (f) => !/\.mjs$|harness\.html$/.test(f) });
for (const p of ['slider', 'morph']) await cp(path.join(root, 'packages', p, 'dist', 'demo'), path.join(out, p), { recursive: true });
if (process.argv.includes('--noindex')) {
  const tag = '<meta name="robots" content="noindex">';
  const mark = async (dir) => { for (const e of await readdir(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) await mark(f); else if (f.endsWith('.html')) { const h = await readFile(f, 'utf8'); if (!h.includes(tag)) { if (!/<head[^>]*>/i.test(h)) throw new Error(`no head in ${f}`); await writeFile(f, h.replace(/<head[^>]*>/i, (m) => `${m}\n${tag}`)); } } } };
  await mark(out);
}
const count = async (dir) => { let n = 0; for (const e of await readdir(dir, { withFileTypes: true })) n += e.isDirectory() ? await count(path.join(dir, e.name)) : 1; return n; };
console.log(`dist/site: ${await count(out)} files (the guide, slider/ ${await count(path.join(out, 'slider'))}, morph/ ${await count(path.join(out, 'morph'))})`);
