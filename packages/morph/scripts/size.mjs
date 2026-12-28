// Bundles and minifies each module the way a site would ship it and reports the size, min and min+gzip.
import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';

const kb = n => `${(n / 1024).toFixed(2)} kB`;
for (const m of ['morph', 'gallery']) {
  const r = await build({ entryPoints: [`src/${m}.ts`], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false });
  const c = r.outputFiles[0].contents;
  console.log(`morph/${m}: ${kb(c.length)} min, ${kb(gzipSync(c, { level: 9 }).length)} min+gzip`);
}
