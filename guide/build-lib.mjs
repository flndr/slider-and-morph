// The two libraries as plain scripts for the guide's minimal demos (guide/live/): no modules, because the artifact's frame has no
// origin to import from. Writes live/lib/slider.js (global SLIDER: slider, tracks), live/lib/morph.js (global MORPH: morph,
// reveal, gallery, lift, dive) and copies track.css and gallery.css beside them. Not minified: it is there to be read.
//   node guide/build-lib.mjs        (at the repository's root; run again after the libraries' sources change)
import { build } from 'esbuild';
import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const deck = path.join(here, '..', 'packages', 'slider', 'src');
const morph = path.join(here, '..', 'packages', 'morph', 'src');
const out = path.join(here, 'live', 'lib');
const common = { bundle: true, format: 'iife', target: 'es2020', write: true, legalComments: 'none' };

await build({
  ...common, globalName: 'SLIDER', outfile: path.join(out, 'slider.js'),
  stdin: { resolveDir: deck, loader: 'ts', contents: `export { slider } from './index'; export { tracks } from './track';` },
  banner: { js: '/* @flndr/slider as a plain script: SLIDER.slider, SLIDER.tracks. Built by guide/build-lib.mjs from packages/slider/src. */' },
});
await build({
  ...common, globalName: 'MORPH', outfile: path.join(out, 'morph.js'),
  stdin: { resolveDir: morph, loader: 'ts', contents: `export { morph, reveal } from './morph'; export { gallery, lift, dive } from './gallery';` },
  banner: { js: '/* @flndr/morph as a plain script: MORPH.morph, MORPH.gallery, MORPH.lift, MORPH.dive, MORPH.reveal. Built by guide/build-lib.mjs from packages/morph/src. */' },
});
await copyFile(path.join(deck, 'track.css'), path.join(out, 'track.css'));
await copyFile(path.join(morph, 'gallery.css'), path.join(out, 'gallery.css'));
console.log('live/lib: slider.js, morph.js, track.css, gallery.css');
