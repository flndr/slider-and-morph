/**
 * Gallery: tiles that open into pages (CATALOGUE.md; Tom, 2026-11-10: "an individual component … I might scroll over the
 * grid without opening anything in it, but I could decide to click on one of those grid items and then morph to the full
 * screen page").
 *
 * A plain component in any page, or in one screen of a slider: it takes no scrolling and adds nothing to the page. Each Tile
 * (`a[data-tile]`) holds its page's Cover at full screen size (`[data-tile-cover]`) inside a box of the screen's proportions
 * (`[data-tile-view]`); the script scales each cover to its box, so the miniature is exactly the page the tile opens. The
 * layout is CSS (gallery.css): `data-gallery="grid|strip|column"`, `data-gallery-narrow` for phones; the script sets
 * `data-gallery-layout` to the one that applies. Lift and Dive, two Morph transitions, open a tile from wherever it is.
 */
import type { MorphContext, Transition } from './morph';

export type Layout = 'grid' | 'strip' | 'column';

export interface GalleryOptions {
  /** Default: the element's `data-gallery`, else 'grid'. */
  layout?: Layout;
  /** The layout under `narrowQuery`. Default: the element's `data-gallery-narrow`, else the same layout. */
  narrow?: Layout;
  /** Default '(max-width: 760px)'. */
  narrowQuery?: string;
}

export interface Gallery {
  readonly layout: Layout;
  readonly tiles: HTMLElement[];
  /** Scales the covers again (after tiles were added or the box changed outside a resize). */
  refresh(): void;
  destroy(): void;
}

const viewport = () => [document.documentElement.clientWidth, document.documentElement.clientHeight];
const viewOf = (tile: HTMLElement) => tile.querySelector<HTMLElement>('[data-tile-view]') ?? tile;
const tileOf = (el: HTMLElement) => el.closest<HTMLElement>('[data-tile]') ?? el;
const galleryOf = (el: HTMLElement) => el.closest<HTMLElement>('[data-gallery]');

export function gallery(el: HTMLElement, options: GalleryOptions = {}): Gallery {
  const wide = options.layout ?? (el.dataset.gallery as Layout) ?? 'grid';
  const narrow = options.narrow ?? (el.dataset.galleryNarrow as Layout) ?? wide;
  const mq = matchMedia(options.narrowQuery ?? '(max-width: 760px)');
  let layout: Layout = wide;
  const tiles = Array.from(el.querySelectorAll<HTMLElement>('[data-tile]'));
  const views = tiles.map(viewOf);

  /** The screen's size and proportions for the covers, each cover's scale for its box. */
  const scale = () => {
    const [w, h] = viewport();
    el.style.setProperty('--gallery-w', `${w}px`);
    el.style.setProperty('--gallery-h', `${h}px`);
    el.style.setProperty('--gallery-ratio', `${w} / ${h}`);
    for (const v of views) v.style.setProperty('--tile-scale', String(v.clientWidth / (w || 1)));
  };
  const apply = () => {
    layout = mq.matches ? narrow : wide;
    el.dataset.galleryLayout = layout;
    scale();
  };
  const ro = new ResizeObserver(scale);
  views.forEach(v => ro.observe(v));
  addEventListener('resize', scale);
  mq.addEventListener('change', apply);
  apply();

  return {
    get layout() { return layout; },
    tiles,
    refresh: apply,
    destroy() {
      ro.disconnect();
      removeEventListener('resize', scale);
      mq.removeEventListener('change', apply);
    },
  };
}

/**
 * Brings a tile into view at once, the least it takes: inside its Gallery when that is a sideways scroller (a Strip), and in
 * the page (a page opened directly goes up to its gallery at the top, where the tile may lie below the fold). Nothing else is
 * scrolled (scrollIntoView would also scroll a box with overflow: hidden round the tile), nothing moves when it is in view.
 */
const reach = (tile: HTMLElement) => {
  const box = galleryOf(tile), view = viewOf(tile);
  if (box && box.scrollWidth > box.clientWidth && /auto|scroll/.test(getComputedStyle(box).overflowX)) {
    const b = box.getBoundingClientRect(), r = view.getBoundingClientRect();
    if (r.left < b.left) box.scrollLeft -= b.left - r.left;
    else if (r.right > b.right) box.scrollLeft += r.right - b.right;
  }
  const r = view.getBoundingClientRect(), h = document.documentElement.clientHeight;
  if (r.top < 0) scrollBy({ top: r.top, behavior: 'instant' });
  else if (r.bottom > h) scrollBy({ top: Math.min(r.top, r.bottom - h), behavior: 'instant' });
};

/** The layer's pose for a tile's box r: at p = 0 it covers r, at p = 1 the screen. */
const pose = (layer: HTMLElement, r: DOMRect, p: number) => {
  const [w] = viewport(), s = r.width / (w || 1), k = s + (1 - s) * p;
  layer.style.transformOrigin = '0 0';
  layer.style.transform = `translate(${r.left * (1 - p)}px, ${r.top * (1 - p)}px) scale(${k})`;
};
const others = (tile: HTMLElement) => Array.from(galleryOf(tile)?.querySelectorAll<HTMLElement>('[data-tile]') ?? []).filter(t => t !== tile);

/**
 * Lift: the tile's miniature grows from its box to the screen while the other tiles fade; back, it shrinks onto the tile. It
 * draws on Morph's cover layer, so a tile in a clipped box, a strip or a slider screen still reaches the whole screen.
 */
export const lift: Transition = {
  async open(from, cover, ctx: MorphContext) {
    const tile = tileOf(from), view = viewOf(tile), r = view.getBoundingClientRect(), rest = others(tile);
    const layer = ctx.layer(cover);
    pose(layer, r, 0);
    view.style.visibility = 'hidden';
    await ctx.play(p => { pose(layer, r, p); rest.forEach(t => { t.style.opacity = String(1 - p); }); });
    return () => layer.remove();
  },
  async close(to, layer, ctx: MorphContext) {
    const tile = tileOf(to), view = viewOf(tile), rest = others(tile);
    reach(tile);
    const r = view.getBoundingClientRect();
    view.style.visibility = 'hidden';
    await ctx.play(p => { pose(layer, r, 1 - p); rest.forEach(t => { t.style.opacity = String(p); }); });
    view.style.visibility = '';
    rest.forEach(t => { t.style.opacity = ''; });
    layer.remove();
  },
};

/** The Gallery's transform that puts box r (a tile, in the screen) onto the whole screen, at p. */
const zoom = (g: HTMLElement, r: DOMRect, e: DOMRect, p: number) => {
  const [w] = viewport(), s = w / (r.width || 1), k = 1 + (s - 1) * p;
  const tx = (-e.left - s * (r.left - e.left)) * p, ty = (-e.top - s * (r.top - e.top)) * p;
  g.style.transformOrigin = '0 0';
  g.style.transform = p ? `translate(${tx}px, ${ty}px) scale(${k})` : '';
};

/**
 * Dive: the whole Gallery scales up around the tile until the tile fills the screen, its neighbours flying out; back, it
 * zooms out onto the tile. The Gallery element itself moves (above the page around it, under fixed chrome).
 */
export const dive: Transition = {
  async open(from, _cover, ctx: MorphContext) {
    const tile = tileOf(from), g = galleryOf(tile);
    if (!g) return;
    const r = viewOf(tile).getBoundingClientRect(), e = g.getBoundingClientRect();
    Object.assign(g.style, { position: 'relative', zIndex: '8' });
    await ctx.play(p => zoom(g, r, e, p));
  },
  async close(to, layer, ctx: MorphContext) {
    const tile = tileOf(to), g = galleryOf(tile);
    if (!g) { layer.remove(); return; }
    reach(tile);
    const r = viewOf(tile).getBoundingClientRect(), e = g.getBoundingClientRect();
    Object.assign(g.style, { position: 'relative', zIndex: '8' });
    zoom(g, r, e, 1);
    layer.remove();
    await ctx.play(p => zoom(g, r, e, 1 - p));
    Object.assign(g.style, { position: '', zIndex: '', transform: '', transformOrigin: '' });
  },
};
