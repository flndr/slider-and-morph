# Catalogue

Everything the two libraries have, by name. Use the names to ask for things ("a Strip of the projects in one screen, Dive into each project page, a Porthole to the about page") and to find them here: every name is unique, has its own heading, and the page `catalogue.html` in both packages' demos (this file, rendered at build time) links each one by its name, e.g. `catalogue.html#dive`.

Two packages, which import nothing from each other:

- **slider** (`packages/slider/`): the Slider, one gesture moves one screen, and what builds on it: Progress values, the Track and its effects. Demos: `packages/slider/demo`.
- **morph** (`packages/morph/`): a tile or a window opens into a page. Morph (page transitions between real pages, swapped in place) and the Gallery (tiles in a Grid, a Strip or a Column). Works on any page, with or without the Slider. Demos: `packages/morph/demo`, with no slider loaded.

For agents: this file is the map. Each entry says what the thing is, its package, the markup it needs, its options, the files it lives in, and the demo that shows it. The rules a page must follow to be swapped by Morph are under [Rules for swapped pages](#rules-for-swapped-pages). The decisions behind each part are in the plans, written before the rename of 2026-12-27 and kept with the old names (full-page-scroll, Portal, the effect Morph): `docs/plans/PLAN.md` (Slider), `PLAN-2.md` (effects), `PLAN-CARD.md` (Track), `PLAN-PORTAL.md` (Gallery, Morph, the two packages).

## At a glance

| Name | Kind | Package | In one line | Demo |
|---|---|---|---|---|
| [Slider](#slider) | module | slider | one gesture moves one screen | [basics.html](packages/slider/demo/basics.html) |
| [Progress values](#progress-values) | slider part | slider | where each screen is, as CSS variables | [progress.html](packages/slider/demo/progress.html) |
| [Track](#track) | module | slider | a picture held in place while the page passes stops | [card.html](packages/slider/demo/card.html) |
| [Morph](#morph) | module | morph | page transitions between real pages, swapped in place | [morph overview](packages/morph/demo/index.html) |
| [Gallery](#gallery) | module | morph | tiles that open into pages, in any page or screen | [grid.html](packages/morph/demo/grid.html) |
| [Grid](#grid) | layout | morph | tiles in rows | [grid.html](packages/morph/demo/grid.html) |
| [Strip](#strip) | layout | morph | tiles in a row, moved sideways | [strip.html](packages/morph/demo/strip.html) |
| [Column](#column) | layout | morph | tiles one above the other; the phone layout | [column.html](packages/morph/demo/column.html) |
| [Lift](#lift) | transition | morph | the tile grows from its place to the screen | [grid.html](packages/morph/demo/grid.html) |
| [Dive](#dive) | transition | morph | the whole Gallery zooms into the tile | [strip.html](packages/morph/demo/strip.html) |
| [Reveal](#reveal) | transition | morph | a Porthole's window grows to the screen | [a project page](packages/morph/demo/work/ledger.html) |
| [Cover](#cover) | element | morph | a page's first screen; every page transition ends on it | [a project page](packages/morph/demo/work/atlas.html) |
| [Tile](#tile) | element | morph | a link holding a page's Cover in miniature | [grid.html](packages/morph/demo/grid.html) |
| [Porthole](#porthole) | element | morph | a window onto another page's Cover | [a project page](packages/morph/demo/work/field-notes.html) |
| [Window](#window) | element | slider | a box onto a full-screen picture that opens or closes | [card.html](packages/slider/demo/card.html) |
| [Stage and Step](#stage-and-step) | element | slider | the parts of a Track | [card.html](packages/slider/demo/card.html) |
| [Card](#card) | track effect | slider | the page closes to a centred card | [card.html#a](packages/slider/demo/card.html#a) |
| [Zoom out](#zoom-out) | track effect | slider | the page shrinks into a row of its neighbours | [card.html#b](packages/slider/demo/card.html#b) |
| [Beside](#beside) | track effect | slider | the page becomes the picture beside its text | [card.html#c](packages/slider/demo/card.html#c) |
| [Split](#split) | track effect | slider | the page breaks into three cards | [card.html#d](packages/slider/demo/card.html#d) |
| [Grow](#grow) | track effect | slider | a card in the page grows into the screen | [card.html#e](packages/slider/demo/card.html#e) |
| [Stack](#stack) | scroll effect | slider | screens slide over the one before | [stack.html](packages/slider/demo/stack.html) |
| [Depth](#depth) | scroll effect | slider | layers in a slide at three speeds | [depth.html](packages/slider/demo/depth.html) |
| [Blend](#blend) | scroll effect | slider | one background colour blends between screens | [blend.html](packages/slider/demo/blend.html) |
| [Nudge](#nudge) | slider part | slider | a small bump at the first and last screen | [feel.html](packages/slider/demo/feel.html) |
| [Fast](#fast) | slider option | slider | a hard flick moves faster | [feel.html](packages/slider/demo/feel.html) |
| [Drag](#drag) | slider option | slider | the page follows a finger or the mouse | [drag.html](packages/slider/demo/drag.html) |
| [Rail, Thumb, Minimap, Counter, Next](#indicators) | demo chrome | slider demo | five section indicators | [indicators.html](packages/slider/demo/indicators.html) |
| [Header colours](#header-colours) | demo chrome | both demos | the header takes the colours under it | every demo |

## The Slider (slider)

### Slider

One gesture moves one screen; the page keeps its native scroll. Sections are `[data-slider-section]` inside a root; a wheel notch, a flick, a swipe, a key or a link moves one. A section taller than the screen scrolls inside first; slides (`[data-slider-slides]`) move sideways, and a slide may be narrower than its container (a Strip of tiles). Input, options, events and CSS hooks: `packages/slider/README.md`.

```ts
import { slider } from '@flndr/slider';
const deck = slider(document.querySelector('main')!, { progress: true });
```

### Progress values

With `progress: true` the Slider writes, every frame: `--slider-p` on each section and slide (0 in place, −1 one screen below, +1 one screen above; `--slider-d` the same without the sign), `--slider-in` on each tall section (how far into it, in screens), `--slider-page` and `--slider-progress` on `<html>`. Every scroll effect here is CSS on these values.

### Track

A stage held in place while the page passes stops: the base of the track effects ([Card](#card), [Zoom out](#zoom-out), [Beside](#beside), [Split](#split), [Grow](#grow)). `--track-t` is how far into the track in screens, `--track-a` runs 0 → 1 to the first stop, `--track-b` 0 → 1 to the second. Two modes: **step** (the stage and its steps are sections; one gesture plays one stop; the stage's `--slider-p` is the position) and **scrub** (the track is one tall section that follows the wheel; its `--slider-in` is the position). Needs `progress: true`. Files: `packages/slider/src/track.ts`, `track.css`.

```html
<div data-track>
  <section data-slider-section data-track-stage id="a"> … the picture … </section>
  <section data-slider-section data-track-step id="a-1"></section>
  <section data-slider-section data-track-step id="a-2"></section>
</div>
```

```ts
import '@flndr/slider/track.css';
import { tracks } from '@flndr/slider/track';
tracks(document, 'scrub'); // before the Slider starts; leave it out for step
```

### Window

A box onto a full-screen picture that moves from one box to another (by default from the whole screen) by `--win-k`, the picture keeping its size and being cropped: the piece every track effect but Zoom out is made of. The box is fractions of the parent (`--win-x`, `--win-y`, `--win-w`, `--win-h`, and `--win-x0` … for where it starts). Drawn with clip-path, or with transforms only under `[data-window-draw="scale"]` (no repaint, no rounded corners); `--window-radius` rounds it as it closes. In `packages/slider/src/track.css`.

```html
<div data-window style="--win-k: var(--track-a); --win-x: .21; --win-y: .16; --win-w: .58; --win-h: .68">
  <div data-window-in> … the full-screen picture … </div>
</div>
```

### Stage and Step

The parts of a [Track](#track): `[data-track-stage]`, the full-screen picture held in place (sticky), and `[data-track-step]`, an empty screen per further stop.

## Track effects (slider)

Recipes on a [Track](#track), each a few lines of CSS on `--track-a` and `--track-b` in `packages/slider/demo/card.css`; all five work in step and scrub mode and with both ways of drawing a Window. Corners are square; `?radius=18` gives superwhisper's.

### Card

The page closes to a centred card (superwhisper.com's effect): a Window from the whole screen to a box in the middle; the content keeps its size, the giant word fades and grows, the screenshots rise into the card. Second stop: a caption under the card. Called "window" in `PLAN-CARD.md`. Demo: [card.html#a](packages/slider/demo/card.html#a).

### Zoom out

The whole page shrinks with its content (a scale, no Window) and turns out to be one tile in a row of its neighbours; the second stop pans to the next and zooms into it. Scroll down and the row appears, scroll on and it closes again. Demo: [card.html#b](packages/slider/demo/card.html#b).

### Beside

The page closes toward one side and becomes the picture beside its own text; the second stop slides the next project into the same window. Demo: [card.html#c](packages/slider/demo/card.html#c).

### Split

The page breaks into three Windows, the gaps opening through the giant word; at the second stop each card becomes a project rising into it. Rows on a phone. Demo: [card.html#d](packages/slider/demo/card.html#d).

### Grow

The other way round: a card beside text grows until it is the screen, and the page's giant word rises in. The scroll-driven cousin of [Reveal](#reveal). Demo: [card.html#e](packages/slider/demo/card.html#e).

## Scroll effects (slider)

CSS on the [Progress values](#progress-values), no module of their own.

### Stack

Each screen slides over the one before, which stays, darkens and shrinks a little: sections with `position: sticky; top: 0`; the Slider measures sticky sections where they sit. Demo: [stack.html](packages/slider/demo/stack.html).

### Depth

Three layers in each slide moving at three speeds (0.6×, 1×, 1.3× of the strip) by `--slider-p`. Demo: [depth.html](packages/slider/demo/depth.html).

### Blend

One background colour blending from screen to screen during the move instead of a seam; the body's background carries the blend (Safari's strips follow it). Not the morph demo: that one is Morph's. Demo: [blend.html](packages/slider/demo/blend.html).

## Slider parts and options (slider)

### Nudge

Input past the first or last screen or slide gives a short elastic bump of the content instead of nothing: `slider:edge` and `data-slider-edge` for 400 ms, once per gesture. Demo: [feel.html](packages/slider/demo/feel.html).

### Fast

`fast: 0…1`: the hardest gestures move in `(1 − fast) × duration`; keys and links keep the full duration. Demo: [feel.html](packages/slider/demo/feel.html).

### Drag

`drag: 'touch' | 'pointer'`: the page follows a finger (and the mouse), goes on or back on release, and stretches like a rubber band at the ends. Demo: [drag.html](packages/slider/demo/drag.html).

## Morph and the Gallery (morph)

### Morph

Page transitions between real pages, swapped in place without a reload. A link `a[data-morph]` opens its page: Morph fetches it (prefetched on hover, focus and touch), plays a transition that ends with the screen looking exactly like the page's [Cover](#cover), pushes the address, swaps `main`, the title and any new stylesheets, and starts the page at the top. Back, and Escape on a page opened this way, play the transition backwards onto the element the page came from; the scroll position comes back with it. Forward plays it again. Escape on a page opened directly goes up (`<link rel="up">`, or the `up` option); an address with a hash starts there at its element (a project page can go up to `/#work`, the row it was opened from). While a transition runs, `<html>` has `data-morph-busy`. Every page is a real page and works without the script. Same-document only, so it is smooth in Firefox and Zen too (Firefox 157 has no cross-document View Transitions; checked 2026-11-10). File: `packages/morph/src/morph.ts`.

```ts
import { morph } from '@flndr/morph';
import { dive, lift } from '@flndr/morph/gallery';
const p = morph({ transitions: { dive, lift } }); // Reveal is built in
document.addEventListener('morph:swap', setUpThePage); // a swapped page's scripts do not run
```

Options: `root` (`main`), `links` (`a[data-morph]`), `cover` (`[data-cover]`), `transitions`, `fallback` (`reveal`), `duration` and `easing` (default the root's `--slider-duration` and `--slider-easing`, else 700 ms and `cubic-bezier(.7, 0, .2, 1)`), `reducedMotion`, `escape`, `layer` (the stacking level of the cover layer, default 9, under fixed chrome), `up`, `htmlAttributes` (attributes of `<html>` the new page brings, e.g. `['class']` when pages style themselves by a class there; none by default). Events on the document: `morph:start`, `morph:swap` (detail: `url`, `direction` forward/back/none, `kind`; fires on the new root), `morph:done`. API: `go(url, { kind, from })`, `close()`, `busy`, `use(name, transition)`, `destroy()`. A transition is `{ open(from, cover, ctx), close(to, layer, ctx) }`; `ctx` has `play`, `duration`, `ease`, `still` and `layer(cover)`.

### Gallery

Tiles that open into pages: a plain component in any page, or in one screen of a Slider. It takes no scrolling and adds nothing to the page; you scroll past it, or click a tile and it opens. Each [Tile](#tile) holds its page's [Cover](#cover) at full screen size, and the script scales each Cover to its tile's box, so the miniature is exactly the page it opens. The layout is CSS: [Grid](#grid), [Strip](#strip) or [Column](#column), with another one for phones. Opening is a Morph transition: [Lift](#lift) or [Dive](#dive). Files: `packages/morph/src/gallery.ts`, `gallery.css`.

```html
<div data-gallery="strip" data-gallery-narrow="column">
  <a data-tile="atlas" data-morph="dive" href="work/atlas.html" aria-label="Atlas, map app, 2026">
    <span data-tile-view><span data-tile-cover> … the page's Cover, the same markup … </span></span>
    Atlas · map app · 2026
  </a>
  …
</div>
```

```ts
import '@flndr/morph/gallery.css';
import { gallery } from '@flndr/morph/gallery';
const g = gallery(document.querySelector('[data-gallery]')!); // g.destroy() before its markup goes
```

Options: `layout`, `narrow` and `narrowQuery` (default `(max-width: 760px)`). The script sets `data-gallery-layout` (the layout that applies), `--gallery-w`, `--gallery-h`, `--gallery-ratio` (the screen) and each tile's `--tile-scale`. CSS variables: `--gallery-gap`, `--gallery-columns`, `--gallery-tile` (a Strip tile's width), `--gallery-column` (a Column's).

### Grid

Tiles in rows, `--gallery-columns` wide (three in the demo, two on a phone). `data-gallery="grid"`. An overview of everything. Demo: [grid.html](packages/morph/demo/grid.html), opening with Lift.

### Strip

Tiles in a row, moved sideways. `data-gallery="strip"`; on a page alone a native sideways scroller with snap (trackpad, Shift+wheel, a swipe); in a Slider screen also the Slider's slides container (`data-slider-slides`), so a sideways gesture moves one tile and scrolling down moves on to the next screen without opening anything (not shown in a demo yet). Goes well with `data-gallery-narrow="column"` for phones. Demo: [strip.html](packages/morph/demo/strip.html), opening with Dive.

### Column

Tiles one above the other, at most `--gallery-column` wide: the layout for a phone. `data-gallery="column"`; in a Slider screen that screen is taller than the window, scrolls through, and the next gesture moves on (not shown in a demo yet). Demo: [column.html](packages/morph/demo/column.html).

## Page transitions (morph)

### Lift

The tile's miniature grows from its place to the screen while the other tiles fade; there it is the next page's Cover, and the page is swapped in. Back, the page fades to its Cover if it was scrolled, and the Cover shrinks into its tile again. It draws on Morph's cover layer, so a tile in a clipped box, a Strip or a Slider screen still reaches the whole screen. `data-morph="lift"`; register `lift` from `@flndr/morph/gallery`. Demo: [grid.html](packages/morph/demo/grid.html), [column.html](packages/morph/demo/column.html).

### Dive

The whole Gallery scales up around the tile until the tile fills the screen, its neighbours flying out past the edges; back, it zooms out onto the tile. The Gallery element itself moves, above the page around it and under fixed chrome. `data-morph="dive"`. Demo: [strip.html](packages/morph/demo/strip.html); `?open=dive` on any gallery page, `?open=lift` on the strip.

### Reveal

A [Porthole](#porthole)'s window grows until it is the screen; back, it shrinks onto the Porthole again, at the scroll position the page was left at. Built into Morph; the fallback for a morph link that names no transition. Demo: the "next" Porthole at the end of every project page.

## Elements (morph)

### Cover

A page's first screen, `[data-cover]` inside `main`: one full screen (`100svh`) whose look depends only on itself. Every page transition ends on it, so a Tile or a Porthole showing the same markup looks exactly like the page it opens. In the morph demo `cover()` in `packages/morph/demo/render.ts` renders it for the Tile, the page and the Porthole alike.

### Tile

A link in a Gallery (`a[data-tile]`): `[data-tile-view]`, a box of the screen's proportions, holding `[data-tile-cover]`, the page's Cover at full screen size, which the Gallery scales to the box; the caption beside or under it is ordinary markup. `data-tile` is its key.

### Porthole

A window onto another page's Cover, anywhere on a page: a link with `data-morph="reveal"` whose `[data-porthole]` box has `clip-path: inset(0)` and holds that Cover with `position: fixed; inset: 0`, so the box shows the Cover at full size, cropped. Clicking it plays [Reveal](#reveal). An "about" section on a home page could be a Porthole onto the about page.

```html
<a data-morph="reveal" href="about.html">
  <span data-porthole style="display: block; height: 60svh; clip-path: inset(0)">
    <header class="cover" style="position: fixed; inset: 0"> … the about page's Cover … </header>
  </span>
</a>
```

## Demo chrome

Parts of the demo pages, not of the libraries.

### Indicators

Five section indicators on the slider demo, each also a menu with the names behind a blur: Rail (A), Thumb (B), Minimap (E), Counter (G) and Next (H).  Demo: [indicators.html](packages/slider/demo/indicators.html).

### Header colours

The demo headers take their colours from the page under them. The slider demo has three ways: `under` (the section under it), `nearest` (the screen closest to being in place, for blends), `point` (whatever is painted there; hit testing follows clip-path and transforms, so a Window counts only where it shows); the morph demo uses `point`. Both headers have the menu to everything: their own pages by group, the other package's demos, the guide, the catalogue.

## Rules for swapped pages

What a page needs so Morph can swap it in, and what a page swapped in can rely on.

1. The swapped part is `main` (the `root` option); everything outside it (header, menus, fixed chrome) stays and is not re-rendered. Fixed chrome sits above the cover layer (z-index over 9).
2. The first screen is the page's Cover, `[data-cover]`, exactly one per page. A Tile or Porthole that opens the page shows the same markup without the attribute.
3. A Cover's look depends only on itself, not on its ancestors or its position: the same CSS must draw it in a Tile, in a Porthole and at the top of its page.
4. Scripts in a swapped-in page do not run. Every page loads the same script, which sets up whatever `main` holds now: on load and on `morph:swap`. Destroy what the last page set up (a Gallery, listeners) first.
5. Addresses inside `main` are made absolute when the page is fetched, so relative links and pictures work from any page. Stylesheets the new page has and the current one does not are added before the swap. Morph finds the tile a page came from by its exact address, query included.
6. A page opened directly works without Morph; give it `<link rel="up">` (or the `up` option) so Escape has somewhere to go. Vite turns any `<link href>` into an asset unless it has `vite-ignore`.
7. With a Slider on the page: disable it on `morph:start`, and on `morph:done` refresh and enable it (or leave it off on a page without screens). Not earlier: enabling aligns the page to the nearest section, and Morph restores the scroll position last.
8. No CSS scroll snap while the script runs. With the Slider off during a transition, a snap pulls the page: Chromium moved a page a screen on before Morph saved the place. If the page should snap without script, keep the snap for that case only (a class on `<html>` that a script removes before paint).

## Recipes

**Projects in one screen: a Strip, and a Column on a phone.** A Slider section holding `[data-gallery="strip"][data-gallery-narrow="column"][data-slider-slides]` with one Tile per project, each project page starting with its Cover. One script on every page: `morph({ transitions: { dive, lift } })`, and on load and on `morph:swap` a Gallery where there is one, the Slider refreshed (rule 7). The morph demo (`packages/morph/demo`) is the same without the Slider.

**A Porthole to another page (the about section).** A link with `data-morph="reveal"` holding the about page's Cover in a `[data-porthole]` window; the about page starts with that Cover. Morph with no extra transition.

**A track effect on a page.** `track.css`, a `[data-track]` with a stage and two steps, the Slider with `progress: true`, and the effect's CSS from `packages/slider/demo/card.css`.
