# Slider and morph

Two small libraries without dependencies that work without each other.

**The guide and every demo: https://flndr.github.io/slider-and-morph/**

- **[`@flndr/slider`](packages/slider/README.md)**: one gesture moves one screen, on the page's native scroll. Sideways slides, tall sections, progress values for effects in CSS, and the Track with its effects (Card, Zoom out, Beside, Split, Grow). Demos: `packages/slider/demo`.
- **[`@flndr/morph`](packages/morph/README.md)**: a tile or a window opens into a real page, swapped in place (Lift, Dive, Reveal), and the Gallery that holds the tiles (Grid, Strip, Column). Demos: `packages/morph/demo`.

Every part has one name. [`CATALOGUE.md`](CATALOGUE.md) lists them all with markup, options and demo; the [guide](https://flndr.github.io/slider-and-morph/) shows each as a small drawing with a minimal live demo of its own.

```js
import { slider } from '@flndr/slider';
const deck = slider(document.querySelector('main'));   // sections are [data-slider-section]
deck.next();

import { morph } from '@flndr/morph';
import { gallery, lift, dive } from '@flndr/morph/gallery';
morph({ transitions: { lift, dive } });                // links are a[data-morph]
```

## Working here

```
npm install            # once, at the root, for both packages
npm test               # both suites, Chromium and Firefox
npm run dev --workspace packages/slider    # http://127.0.0.1:4330
npm run dev --workspace packages/morph     # http://127.0.0.1:4340
npm run guide:check    # the guide and every minimal demo
npm run site           # dist/site: the guide and both demos as one site, as it is on GitHub Pages
```

## Using them in a site

The packages are not on a registry. `npm run release` writes `release/flndr-slider-<version>.tgz` and `release/flndr-morph-<version>.tgz`; a site keeps the two files (in a `vendor/` folder) and depends on them:

```json
"dependencies": {
  "@flndr/slider": "file:vendor/flndr-slider-0.2.0.tgz",
  "@flndr/morph": "file:vendor/flndr-morph-0.2.0.tgz"
}
```

`node scripts/check-release.mjs` installs the release files into an empty project and uses them in both browsers. Each package's README has the same steps under "Install", so they travel with the release file.

The demos' projects (Atlas, Ledger, Harbor, Field notes, Signal, Orchard, Kiln) are invented.

## Licence

[MIT](LICENSE). The demos' fonts, Barlow and JetBrains Mono, are under the SIL Open Font License (`demo/public/fonts/LICENSE.txt` in each package).
