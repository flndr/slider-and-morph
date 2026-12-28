// Bundles and minifies the library the way a site would ship it and reports the size, min and min+gzip.
import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const BUDGET = 12 * 1024; // round 1 was 7.7 kB, round 2 (L1–L5, all opt-in) about 11
const out = await build({ entryPoints: ['src/index.ts'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false });
const code = out.outputFiles[0].contents;
mkdirSync('dist', { recursive: true });
writeFileSync('dist/slider.min.js', code);
const gz = gzipSync(code, { level: 9 }).length;
const kb = n => `${(n / 1024).toFixed(2)} kB`;
console.log(`slider: ${kb(code.length)} min, ${kb(gz)} min+gzip (budget ${kb(BUDGET)})${gz > BUDGET ? '  OVER BUDGET' : ''}`);

// the Track module on its own (Morph and the Gallery are the morph/ package now)
for (const m of ['track']) {
  const r = await build({ entryPoints: [`src/${m}.ts`], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false });
  const c = r.outputFiles[0].contents;
  console.log(`  ${m}: ${kb(c.length)} min, ${kb(gzipSync(c, { level: 9 }).length)} min+gzip`);
}
