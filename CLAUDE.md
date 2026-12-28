# Slider and morph: working notes for Claude

Two libraries that work without each other, with their demos, the catalogue of every part and the guide for people. Public since 2026-12-28 (https://github.com/flndr/slider-and-morph, MIT), the site on GitHub Pages: https://flndr.github.io/slider-and-morph/. Read this first, then `CATALOGUE.md`. What concerns only the owner's machine is in `CLAUDE.local.md`, which is not in the repository.

## Layout

| Path | What |
|---|---|
| `packages/slider/` | **`@flndr/slider`**: the Slider (one gesture moves one screen, native scroll), its Progress values, the Track and the track effects. `src/` the library, `demo/` one page per feature (`npm run dev`, port 4330; `d` = debug overlay), `tests/` Playwright. Was `full-page-scroll`. |
| `packages/morph/` | **`@flndr/morph`**: Morph (page transitions between real pages, swapped in place; Lift, Dive, Reveal) and the Gallery (tiles in a Grid, Strip or Column). `demo/` (`npm run dev`, port 4340; no slider loaded), `tests/`. Was `portal`. Imports nothing from the Slider. |
| `drawings/` | The seven invented projects of both demos, drawn (`projects.ts`), and the pen they are drawn with (`draw.ts`): SVG as strings. Both demos make their pictures of these in their own `demo/pictures.ts`. It belongs to neither package, so the two still import nothing from each other. |
| `guide/` | **The guide for people**: every part as a small drawing that plays, pauses and scrubs, with its explanation, code and a minimal live demo. Plain files, no build: `index.html`, `guide.css`, `engine.js` (the contract for a drawing is its header comment), `demos/<group>.js` and `.css`, `player.js`. Minimal live demos in `guide/live/` run the real libraries as plain scripts from `live/lib/` (`npm run guide:lib` after the libraries change). |
| `CATALOGUE.md` | **Every part of both packages by its name.** When someone says "use X", X is a name from it; anything new gets its entry there, with a unique name, and its drawing, entry and minimal demo in the guide. Both demo sites render it as `catalogue.html`. |
| `scripts/` | `build-site.mjs` (**the one site**, `dist/site`: the guide at its root, the slider's demos in `slider/`, the morph's in `morph/`), `check-site.mjs` (visits every page of it in both engines: nothing thrown, no link leaving the site, none leading nowhere), `build-package.mjs` (a package's `dist/lib`), `release.mjs` (the two release files), `check-release.mjs` (installs them into an empty project and uses them in a browser). |
| `.github/workflows/` | `pages.yml`: builds the one site with `--noindex` and puts it on GitHub Pages, on every push to `main`. No tests in GitHub Actions: run the suites before pushing. |
| `LICENSE` | MIT, also in each package. The demo fonts (Barlow, JetBrains Mono) are under the SIL Open Font License: `demo/public/fonts/LICENSE.txt`. |

## Names (the rename of 2026-12-27)

`fps` became `slider`, `portal` became `morph`, everything else kept its name.

- **Slider**: `slider(root, options)` returns a `Slider`; `[data-slider-section]`, `[data-slider-slides]`, `html[data-slider]`, `--slider-p`, `--slider-d`, `--slider-in`, `slider:leave`, `slider:arrive`. Inside the library a section's slides are a `strip` (the public function took the name `slider`). In demos, tests and the guide an instance is called `deck`: `const deck = slider(main); deck.next()`; the demos expose it as `window.deck`.
- **Track, Window**: unchanged (`tracks()`, `[data-track]`, `--track-a`, `--track-b`, `[data-window]`, `--win-*`).
- **Morph**: `morph(options)` returns a `Morph`; `a[data-morph]`, `html[data-morph-busy]`, `morph:start`, `morph:swap`, `morph:done`. Gallery, Grid, Strip, Column, Lift, Dive, Reveal, Cover, Tile, Porthole are unchanged.
- **Blend** is the scroll effect that used to be called Morph (`blend.html`). "The morph" is the package and its site; "Morph" is its module.

## Commands (at the repository's root; one install for both packages)

```
npm install
npm run typecheck                         # both packages
npm test                                  # both suites, Chromium and Firefox, each against its own production build (ports 4331, 4341)
npm run dev --workspace packages/slider   # http://127.0.0.1:4330
npm run dev --workspace packages/morph    # http://127.0.0.1:4340
npm run guide:lib                         # the libraries as plain scripts for the guide's live demos; after any change to src
npm run guide:check                       # the guide's page and every minimal demo, both engines
node guide/shoot.mjs <group>              # stills of one group of drawings
node guide/try.mjs live/<name>.html --do=wheel:120,wait:900,shot   # use one minimal demo in a browser
npm run site                              # dist/site: the guide, slider/, morph/ as one site with relative links
npm run site:check                        # builds it and visits every page in both engines
node scripts/check-site.mjs --under=/slider-and-morph/   # the same, served in a folder of the host as GitHub Pages does
npm run release                           # release/flndr-slider-<v>.tgz and release/flndr-morph-<v>.tgz
node scripts/check-release.mjs            # the release files installed into an empty project and used in a browser
```

After a change to a library: typecheck, its suite, `guide:lib`, `guide:check`. All must pass before saying something is done.

## One site, relative links

The guide and both packages' demos build into **one site** (`npm run site`), and every link between them is relative: the guide's "open the full demo" buttons go to `slider/…` and `morph/…`, the demos' menus to each other and back to the guide (`../index.html`), the catalogue pages likewise. No page names a host, so the site works at the root of a host, in a folder of one (GitHub Pages) and as plain files. Links name a file, never a folder (`slider/index.html`, not `slider/`): not every place the site is put has a folder index. Under the dev servers the two demos run on their own ports and link to each other there; the guide's buttons to the full demos only work in the built site.

## Invented content only

The demos run on **seven invented projects** (Atlas, Ledger, Harbor, Field notes, Signal, Orchard, Kiln) with drawn pictures (`drawings/`), and say so on the page. Nothing here reads a file outside this repository or shows real projects, texts or photographs. A site that uses the libraries takes the two release files (`npm run release`) and is not this repository's concern beyond not breaking the API without a version.

**The repository is public.** Before committing: no names of real projects or clients, no addresses of other sites, no credentials, nothing copied from elsewhere without its licence.

## The look of demos and the guide

Two colours plus one accent per scope; Barlow for what a person wrote, JetBrains Mono for what a system produced (mono never inside a sentence); radius 0, 1 px hairlines, squares not dots, no shadows except under floating screenshots. Motion is a line that sweeps or the effect being shown; reduced motion is static. No fractional layout values for fixed chrome. The line that drew itself round the card in the Card effect was removed on purpose (2026-12-27): do not bring it back.

## How work is done here

- Firefox (Gecko) is the reference browser. Measure there, not only in Chromium.
- "Tested" means a browser visited the page and nothing was thrown. Screenshots and log greps do not count.
- When an option is picked by letter or number, implement exactly that; do not blend in parts of the others.
- Where the owner's idea conflicts with common practice, keep the idea and note the trade-off.
- Stop at checkpoints when asked to plan; otherwise finish the whole task and report plainly, failures included.
- Commit or push only when asked. **A push to `main` is public at once and deploys the site.**

## Known traps

- `pkill -f` with a pattern that also appears in your own command line kills your own shell. Stop a server by its pid.
- npm 11 blocks install scripts (esbuild's is reported at install); the builds work without it.
- Headless Chromium does not scroll to URL anchors; use Playwright's `scrollIntoViewIfNeeded` for screenshots of lower screens. Its screenshots taken during a move can be shifted; Firefox is the reference.
- Headless Firefox renders in software: frame times measured here say nothing about a real machine.
- Playwright's frame locator sometimes loses an iframe in Firefox when its address changes; `guide/check-live.mjs` asks the frame's document directly for that reason. Firefox can also take long to close; the scripts do not wait for it for ever.
- Safari on iOS tints the strip behind the clock and the one round its toolbar from the `background-color` of the topmost element fixed at that edge. The demo headers carry the colour with `background-clip: text` (`packages/slider/demo/chrome.css`); an invisible fixed layer at an edge must sit below the one carrying the colour. Nothing here can run Safari: iPhone checks are done by hand.
- No CSS scroll snap on a page while the Slider's script runs, and none during a Morph transition (rule 8 of "Rules for swapped pages" in the catalogue).
- A drawing in the guide is a pure function of `t`; no timers, no network, CSS scoped to `[data-demo="name"]`. The guide's files are classic scripts on purpose: they must also run where a page has no origin to import modules from.

## Open

- **Feel**: the morph demo's Covers are inline SVG instead of pictures; a Lift and a Dive still want trying in Firefox on a large screen. Trackpad, iPhone and Safari were never checkable here.
- **The guide's refresh**: go through it once more against both packages and `CATALOGUE.md` (drawings, texts, minimal demos, reference tables). Noted, not started.
- **Search engines** are kept out of the site (`--noindex` in `pages.yml`) while it is a demo.
- **No registry**: the packages are marked private and not on npm; a site takes the release files. How to install them is written in three places that must stay in step: the root `README.md` ("Using them in a site") and "Install" in each package's `README.md`, which is packed into the release file.
