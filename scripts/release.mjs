// The two packages as release files, the way the portfolio takes them: release/flndr-slider-<version>.tgz and release/flndr-morph-<version>.tgz.
//   node scripts/release.mjs        (npm run release)
// Each is built first (prepack). Copy the files to the site's vendor folder and point its dependencies at them.
import { execFileSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'release');
await mkdir(out, { recursive: true });
for (const p of ['slider', 'morph']) {
  const made = execFileSync('npm', ['pack', '--pack-destination', out, '--silent'], { cwd: path.join(root, 'packages', p), encoding: 'utf8' }).trim().split('\n').pop();
  console.log(`release/${made}`);
}
