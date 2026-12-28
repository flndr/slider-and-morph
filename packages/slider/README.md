# slider

One gesture moves one screen. Our replacement for fullPage.js: no dependencies, TypeScript, about 11 kB min+gzip with every feature (round 1 alone was 7.7). The page keeps its native scroll; the library decides where a wheel notch, a trackpad flick, a swipe, a drag, a key or a link goes and animates `window.scrollTo` itself. Why it is built this way: [PLAN.md](../../docs/plans/PLAN.md); the effects, feel and showcase of round 2: [PLAN-2.md](../../docs/plans/PLAN-2.md).

```
npm run dev        # the demos on http://127.0.0.1:4330: the overview at /, one page per feature; d = debug overlay on every page
npm run build      # typecheck, demo build to dist/demo, library size check
npm test           # Playwright against the built demo, Chromium and Firefox
```

| Demo | Shows |
|---|---|
| `/` | the overview, itself full-page: one screen per demo, Enter opens it |
| `basics.html` | round 1: wheel, keys, links, slides, a tall section, fields, events, settings |
| `colors.html` | every screen and slide its own colour; the header in the text colour of the screen under it |
| `progress.html` | the progress values (`progress`), each effect one line of CSS |
| `stack.html` | stacked cards: sticky screens sliding over each other |
| `depth.html` | three layers per slide moving at three speeds |
| `blend.html` | one background colour blending from screen to screen |
| `feel.html` | the nudge at the ends (`slider:edge`) and speed from the gesture (`fast`) |
| `drag.html` | follow the finger and the mouse (`drag`), rubber band at the ends |
| `compare.html` | the browser's CSS snap and this library side by side, fed the same wheel input |
| `projects.html` | the library doing its job: seven invented projects, one screen each, their pictures as sideways slides (`demo/content.ts`, drawn in `demo/pictures.ts`) |
| `indicators.html` | five section indicators (A rail, B thumb, E minimap, G counter, H next), each also a menu with a blur behind the names; keys 1–5 switch, `?v=a\|b\|e\|g\|h&ground=black&behind=veil` |
| `card.html` | page to card, after superwhisper.com: a full-screen picture closes to a card in five variations (A window, B zoom out, C beside, D split, E grow), three stops each; `?mode=scrub` follows the wheel through one tall section per track, `?draw=scale` draws the windows with transforms only, `?radius=18` rounds them; keys 1–5, `s`. Plan: [PLAN-CARD.md](../../docs/plans/PLAN-CARD.md) |
| `catalogue.html` | every module, layout, transition, element and effect of both packages by its name: [CATALOGUE.md](../../CATALOGUE.md) (the repository's root), rendered |

## More than the slider

**Track** (`@flndr/slider/track` and `/track.css`): a picture held in place while the page passes stops, page to card's effects. The morph, a tile or a window opening into a page (Morph, the Gallery with Grid, Strip and Column), is its own package next to this one, [`morph/`](../morph/README.md); neither package imports the other. Every part of both by its name: [CATALOGUE.md](../../CATALOGUE.md), also the demo page `catalogue.html`. Every demo page's header has the menu to everything, grouped, and a link to the morph's site.

## Install

The package is not on a registry. It is installed from a release file, built from this repository (https://github.com/flndr/slider-and-morph):

```
git clone https://github.com/flndr/slider-and-morph.git && cd slider-and-morph
npm install
npm run release        # writes release/flndr-slider-<version>.tgz and release/flndr-morph-<version>.tgz
```

Copy `release/flndr-slider-<version>.tgz` into the project that uses it (a `vendor/` folder, committed with the project), name it in that project's `package.json`, and run `npm install` there:

```json
"dependencies": {
  "@flndr/slider": "file:vendor/flndr-slider-0.2.0.tgz"
}
```

What it gives: `@flndr/slider` (the Slider), `@flndr/slider/track` (the Track) and `@flndr/slider/track.css`. ES modules with type declarations, no dependencies; any bundler that reads `exports` in `package.json` resolves them (Vite, Astro, esbuild). A newer version is taken the same way: build the release file again, replace the file, change the file name in `package.json`, `npm install`. `@flndr/morph` is a package of its own ([README](../morph/README.md)) and installed the same way; neither needs the other.

## Use

```html
<main>
  <section data-slider-section id="hello">…</section>
  <section data-slider-section id="work">
    <div data-slider-slides>            <!-- a horizontal scroller; its children are the slides -->
      <article id="work-1">…</article>
      <article id="work-2">…</article>
    </div>
    <button data-slider-slide="prev">←</button>
    <button data-slider-slide-to="0"></button> <button data-slider-slide-to="1"></button>
    <button data-slider-slide="next">→</button>
  </section>
  <section data-slider-section id="contact">…</section>
</main>
<nav><a href="#hello">Hello</a> <a href="#work">Work</a> <a href="#contact">Contact</a></nav>
```

```ts
import { slider } from '@flndr/slider';

const deck = slider(document.querySelector('main')!, { when: '(min-width: 981px)' });
```

```css
main { --slider-duration: 900ms; --slider-easing: cubic-bezier(.7, 0, .2, 1); } /* tokens drive the motion */
html { scroll-snap-type: y mandatory; }                                   /* the fallback without JS; lifted while the library runs */
[data-slider-section] { min-height: 100svh; scroll-snap-align: start; }
[data-slider-slides] { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
[data-slider-slides] > * { flex: 0 0 100%; scroll-snap-align: start; }
[data-slider-section]:focus, [data-slider-slides] > :focus { outline: none; } /* focus follows a move onto the section itself */
```

The window must be the scroller (not a `body` with `overflow: auto`). Sections can be any height: one taller than the viewport scrolls inside up to its edge, a short last one ends at the page end.

## Input

| Input | Does |
|---|---|
| wheel notch, trackpad flick | one section. Input during a move is ignored; the coasting tail of a flick never moves again; a second flick or a mouse wheel turned steadily does. With `fast`, a hard flick moves faster |
| horizontal flick, Shift+wheel | one slide, where the current section has slides |
| swipe (vertical / sideways) | one section / one slide, past 5 % of the viewport. Inside a section taller than the viewport the page moves under the finger, 1:1, and glides on when let go while moving; at the section's end the next swipe moves on. With `drag`, the page follows the finger everywhere |
| drag with the mouse (`drag: 'pointer'`) | the page follows; on release it goes on (past a quarter screen, or flicked faster than 0.4 px/ms) or back. A drag swallows the click after it; fields, buttons and scrollable boxes are never drag handles |
| any input past the first or last section or slide | an `slider:edge` event and `data-slider-edge` for 400 ms, once per gesture; a drag stretches like a rubber band |
| ↓ PageDown Space / ↑ PageUp Shift+Space | next / previous section; held, it walks one screen at a time |
| Home / End | first / last section |
| → / ← | next / previous slide; nothing at the ends |
| `a[href="#id"]`, `[data-slider-to="id"]` | to that section, slide, or place inside a tall section |
| Tab | focus in another section or an off-screen slide moves there |

Left to the browser: Ctrl+wheel and pinch (zoom), and one finger while pinched in (it pans the zoomed view); keys with Alt, Ctrl or Meta; keys a focused control uses itself (text areas, selects, sliders, number fields, listboxes and the like; a text field keeps its caret keys and Space but not paging; buttons keep Space); a focused element that can still scroll that way (a code block); anything inside `[data-slider-native]` or the `ignore` selector; anything while a modal dialog is open.

## Options

| Option | Default | |
|---|---|---|
| `sections` | `[data-slider-section]` | selector, matched inside the root |
| `slides` | `[data-slider-slides]` | selector for a slides container inside a section |
| `when` | `all` | media query under which the library takes the input. Outside it the page scrolls natively, CSS snap applies, and the library only tracks the current section (attributes, indicator, events with trigger `scroll`) |
| `duration` | `--slider-duration`, else 700 | ms |
| `easing` | `--slider-easing`, else `cubic-bezier(.7, 0, .2, 1)` | CSS keyword, `cubic-bezier()` or a function |
| `reducedMotion` | follows `prefers-reduced-motion` | true: moves are instant (still one screen per gesture) |
| `hash` | `replace` | `replace`: the URL follows without history entries; `push`: back and forward walk the screens; `false`: untouched. The first section keeps a clean URL; a deep link into the current section stays until you leave it |
| `settle` | `true` | after a scroll the library did not make (scrollbar, find in page), move onto the nearest section; never pulls inside a tall one |
| `ignore` | `''` | extra selector whose input is left alone |
| `gestureGap` | 200 | ms of pause that starts a new wheel gesture |
| `minDelta` | 4 | px; smaller wheel deltas are not intent |
| `touchThreshold` | 0.05 | fraction of the viewport a swipe must travel |
| `progress` | `false` | write the progress values every frame: `--slider-p` and `--slider-d` on each section and slide, `--slider-in` on each tall section, `--slider-page` and `--slider-progress` on `<html>` (below) |
| `fast` | `0` | 0…1: the strongest gestures move in (1 − fast) × duration. Wheel strength from the gesture's first 60 ms (the move starts at once and is shortened), touch and drag from the release speed; keys and links always take the full duration |
| `drag` | `false` | `'touch'`: the page follows a finger; `'pointer'`: a finger and the mouse |
| `debug` | – | `(info) => void` with every wheel, touch and drag decision: `move`, `inner`, `native`, `busy`, `tail`, `edge`, `small` |

## API

```ts
deck.next(); deck.prev();                          // Promise<boolean>: true on arrival, false if cancelled or interrupted
deck.goTo('#work-2'); deck.goTo(2, { instant: true, slide: 1 });
deck.nextSlide(); deck.prevSlide(); deck.goToSlide(1, { section: 1 });
deck.current; deck.slide(); deck.sections; deck.enabled; deck.moving;
deck.set({ duration: 400 });                      // options live
deck.disable(); deck.enable();                     // hand the input to the browser and back; tracking goes on
deck.refresh();                                   // after sections or slides changed
deck.destroy();                                   // every listener, attribute and inline style removed
```

## Events

On the root, bubbling. `detail`: `from`, `to`, the elements, `direction`, `trigger` (`wheel`, `touch`, `drag`, `key`, `link`, `control`, `hash`, `focus`, `api`, `settle`, `scroll`), `duration` (ms; `slider:arrive` has the final value after `fast` shortened it).

| Event | |
|---|---|
| `slider:leave` | before a move; `preventDefault()` cancels it |
| `slider:arrive` | the move arrived |
| `slider:slide-leave` | before a slide move; cancelable |
| `slider:slide-arrive` | the slide arrived |
| `slider:toggle` | `detail.enabled` changed (`when`, `disable()`) |
| `slider:edge` | input tried to go past the first or last section or slide; `detail.edge` is `top`, `bottom`, `left` or `right`. Once per gesture |

## CSS hooks

| | |
|---|---|
| `html[data-slider="on"\|"off"]` | whether the library has the input |
| `html[data-slider-moving]`, `[data-slider-slides][data-slider-moving]` | a move is running |
| `html[data-slider-direction="up"\|"down"]` | the last move |
| `[data-slider-current]` | the current section, and the current slide of each section |
| `[data-slider-seen]` | stays once a section or slide has been current (for reveals) |
| `[aria-current="true"]` | on `a[href="#id"]` and `[data-slider-to]` for the current section, on `[data-slider-slide-to]` for the current slide |
| `[aria-disabled="true"]` | on `[data-slider-slide="prev"\|"next"]` at the ends (not `disabled`: that would drop the focus of whoever pressed it) |
| `html[data-slider-edge]`, `[data-slider-slides][data-slider-edge]` | for 400 ms after an edge: `top`, `bottom`, `left`, `right`. Animate the contents, not the sections or slides themselves: the library measures those, and a key pressed during the nudge must land |
| `html[data-slider-dragging]` | a mouse drag is running |
| `--slider-p`, `--slider-d` (with `progress`) | on each section and slide: where it is in screens, 0 in place, −1 one screen below or to the right, +1 above or to the left; a tall section is 0 through its range. `--slider-d` without the sign |
| `--slider-in` (with `progress`) | on each tall section: how far into it, in screens, 0 at its top to (height − viewport) / viewport at its bottom. With `--slider-p` (0 all through a tall section) it makes one scale for both: `calc(var(--slider-p, 0) + var(--slider-in, 0))` runs 0, 1, 2 whether a track is three sections or one tall one (`card.html`) |
| `--slider-page`, `--slider-progress` (with `progress`) | on `<html>`: how far down the page, and the running move's eased progress, 0 to 1 |

Sticky sections work: the library measures them without their stickiness, because a stuck element reports where it is stuck (Chromium and Firefox, for `offsetTop` and `getBoundingClientRect` alike). Stacked cards are `position: sticky; top: 0` sections, each no taller than the viewport.

While on, the library sets inline on `<html>`: `scroll-snap-type: none`, `scroll-behavior: auto`, `overscroll-behavior-y: none`, `overflow-anchor: none`; on slide containers `scroll-snap-type: none`, `scroll-behavior: auto`. It puts every one back when off or destroyed.

## Telling a flick from its tail

A gesture starts after a pause of `gestureGap` or when the wheel turns round; its first delta of at least `minDelta` moves. After that the gesture is held: its own continuation, during the move and after, does nothing. Two things re-arm it: a new flick (the input fell below 60 % of its peak and rose again to almost twice the low), or an even wheel (three deltas within 10 %, each at least 3 × `minDelta`, 200 ms after the arrival). A trackpad tail only decays, so it never re-arms; a mouse wheel turned steadily walks screen by screen. The rule differs from fullPage's (mean of the last 10 deltas ≥ mean of the last 70), which is always true for the first ten events of a gesture and so let one flick move twice after a short or instant move.

## Browsers

Chromium and Firefox are tested (`tests/`, 125 tests × 2 engines; touch in Chromium through CDP). Safari before 26 has no `scrollend`: an idle timer of 150 ms stands in. Needs `ResizeObserver`, `scrollTo({ behavior: 'instant' })`, `focus({ preventScroll })`.

iOS (every browser there runs WebKit) scrolls the page in another process: a position the library writes shows in `scrollY` or `scrollLeft`, and fires its scroll event, a frame or more later. So the library never compares against a position it reads back: it keeps the positions it wrote for 300 ms (`written()` in `animate.ts`); a scroll event at one of them is its own, and while they are fresh the page is where it last put it. Before this (2026-11-05) every move on an iPhone took its own late scroll event for someone else's scroll, let go after one frame and settled back: nothing moved. `tests/lag.spec.ts` applies every `scrollTo` 34 ms late to keep it that way.

iOS also has two viewport heights: on Tom's iPhone 669 px with the full toolbar (`100svh`, and `html.clientHeight`, which the library measures) and 703 px once the toolbar shrinks (`100lvh`), which it does as soon as the browser scrolls the page itself. So the page never scrolls natively under a finger, not even inside a tall section (Tom's option A, 2026-11-05): the toolbar stays full, the viewport stays 669, and screens of `100svh` fill it exactly. Measured with `demo/viewport.html`.

Safari 26 on iOS tints the strip behind the clock and the strip around its toolbar from the page, not from `theme-color`: from the `background-color` of an element fixed at that edge, else from the body's background, which it follows live. A transparent fixed header (with a blur and a veil behind it) froze the top strip on the colour of the first screen. The demos' header now carries the colour of the screen under it as its own `background-color`, with `background-clip: text`, so it is painted only under its own text, which covers it: it looks as before, and the strip follows. With nothing fixed at the bottom edge, the strip around the toolbar is see-through and shows the next screen below the fold, so a strip fixed at the bottom edge (`.edge`, 16 px, no text, the same `background-clip: text`) carries the colour of the screen at the bottom edge; the body's background takes it too. Safari takes the topmost fixed element at an edge, whether it takes the pointer or not: the strip sits above the invisible backdrop bands (which first hid it) and the indicators. Safari also shows a sliver of the page below its last pixel before the toolbar's tint begins, where the next screen showed as a 2 px line; the strip's `::after` paints its colour over the last 4 px and 12 px beyond the edge. Tested on Tom's iPhone with `demo/bars.html` (variants A–H; D, E, F and H follow, F chosen).
