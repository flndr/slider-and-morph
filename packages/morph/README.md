# morph

A tile or a window opens into a page. **Morph** plays page transitions between real pages, swapped in place without a reload; the **Gallery** shows tiles that open into pages, in a Grid, a Strip or a Column. No dependencies, and nothing from slider: it works on any page, with the slider or without. Every part by its name, with markup and options: [CATALOGUE.md](../../CATALOGUE.md). Why it is its own package: [PLAN-PORTAL.md](../../docs/plans/PLAN-PORTAL.md).

```
npm run dev        # the demo on http://127.0.0.1:4340
npm run build      # typecheck, demo build to dist/demo, the modules' sizes
npm test           # Playwright against the built demo, Chromium and Firefox
```

Built with the guide and the slider's demos into one site: `npm run site` at the repository's root (no slider is loaded on these pages).

| Demo | Shows |
|---|---|
| `index.html` | the overview |
| `grid.html` | the seven projects in rows; a tile opens with Lift |
| `strip.html` | in a row, moved sideways; the strip opens with Dive; a Column on a phone |
| `column.html` | one above the other; Lift |
| `work/*.html` | each project's page: its Cover, what the project is, a Porthole to the next project (Reveal) |

`?open=lift|dive` switches how a gallery page's tiles open. Every page has the header with the menu to everything: this site's pages with the catalogue (`catalogue.html`, CATALOGUE.md rendered at build time), the slider demo, page to card.

The seven projects (Atlas, Ledger, Harbor, Field notes, Signal, Orchard, Kiln) are invented for the demo: no such app, company or person. Their words are in `demo/content.ts`; their pictures are drawn in `demo/pictures.ts`, as SVG in the demo's palette, with the pen in `demo/draw.ts`. `vite.config.ts` renders the pages from them, so every page works without the script.

## Install

The package is not on a registry. It is installed from a release file, built from this repository (https://github.com/flndr/slider-and-morph):

```
git clone https://github.com/flndr/slider-and-morph.git && cd slider-and-morph
npm install
npm run release        # writes release/flndr-slider-<version>.tgz and release/flndr-morph-<version>.tgz
```

Copy `release/flndr-morph-<version>.tgz` into the project that uses it (a `vendor/` folder, committed with the project), name it in that project's `package.json`, and run `npm install` there:

```json
"dependencies": {
  "@flndr/morph": "file:vendor/flndr-morph-0.2.0.tgz"
}
```

What it gives: `@flndr/morph` (Morph), `@flndr/morph/gallery` (the Gallery with Lift and Dive) and `@flndr/morph/gallery.css`. ES modules with type declarations, no dependencies; any bundler that reads `exports` in `package.json` resolves them (Vite, Astro, esbuild). A newer version is taken the same way: build the release file again, replace the file, change the file name in `package.json`, `npm install`. `@flndr/slider` is a package of its own ([README](../slider/README.md)) and installed the same way; neither needs the other.

## Use

```html
<main>
  <div data-gallery="strip" data-gallery-narrow="column">
    <a data-tile="atlas" data-morph="dive" href="work/atlas.html" aria-label="Atlas">
      <span data-tile-view><span data-tile-cover> … the page's Cover … </span></span>
      Atlas
    </a>
  </div>
</main>
```

```ts
import '@flndr/morph/gallery.css';
import { morph } from '@flndr/morph';
import { dive, gallery, lift } from '@flndr/morph/gallery';

let galleries = [];
const setup = () => { // on load, and after every swap: a swapped-in page's scripts do not run
  galleries.forEach(g => g.destroy());
  galleries = [...document.querySelectorAll('[data-gallery]')].map(el => gallery(el));
};
morph({ transitions: { dive, lift } }); // Reveal is built in
setup();
document.addEventListener('morph:swap', setup);
```

Each page it opens starts with its Cover (`[data-cover]`, one full screen, the same markup as the tile's) and carries `<link rel="up">` for Escape when opened directly. The rules for pages Morph swaps, and the order with a slider on the page (enable it on `morph:done`): [CATALOGUE.md, Rules for swapped pages](../../CATALOGUE.md#rules-for-swapped-pages).

## Browsers

Chromium and Firefox are tested (`tests/`, 16 tests × 2 engines). Same-document only, so it is smooth in Firefox and Zen, which have no cross-document View Transitions (Firefox 157, checked 2026-11-10). Needs `fetch`, `DOMParser`, `history.pushState`, `ResizeObserver`, `scrollTo({ behavior: 'instant' })`.
