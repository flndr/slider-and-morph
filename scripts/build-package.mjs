// A package as a site installs it: its modules as plain JavaScript with type declarations and its CSS, in dist/lib.
//   node scripts/build-package.mjs packages/slider     (each package's "build:lib" and "prepack" run this)
// One bundle per entry (shared code in a chunk), not minified: the site that uses it minifies, and a person can read it.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';

const PARTS = {
  '@flndr/slider': { entries: ['index', 'track'], css: ['track.css'] },
  '@flndr/morph': { entries: ['morph', 'gallery'], css: ['gallery.css'] },
};
const dir = path.resolve(process.argv[2] ?? '.');
const pkg = JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8'));
const parts = PARTS[pkg.name];
if (!parts) throw new Error(`no build known for ${pkg.name}`);
const out = path.join(dir, 'dist', 'lib');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({
  entryPoints: parts.entries.map((e) => path.join(dir, 'src', `${e}.ts`)), outdir: out, bundle: true, splitting: true, format: 'esm', target: 'es2020',
  chunkNames: 'shared-[hash]', legalComments: 'none', banner: { js: `/* ${pkg.name} ${pkg.version} */` },
});
// the declarations, from the same sources
execFileSync('npx', ['tsc', '-p', path.join(dir, 'tsconfig.lib.json')], { stdio: 'inherit', cwd: dir });
for (const c of parts.css) await copyFile(path.join(dir, 'src', c), path.join(out, c));
console.log(`${pkg.name} ${pkg.version}: dist/lib (${parts.entries.map((e) => `${e}.js`).join(', ')}, ${parts.css.join(', ')}, declarations)`);
