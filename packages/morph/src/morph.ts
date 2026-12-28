/**
 * Morph: page transitions between real pages, swapped in place without a reload (CATALOGUE.md; Tom, 2026-11-10: "when the
 * card morphs to full screen, that this is like a page transition").
 *
 * A link marked `data-morph` (or `data-morph="dive|lift|reveal|…"`) opens its page in place: the library fetches the page,
 * plays a transition that ends with the screen looking exactly like the page's cover (its first screen, `[data-cover]`), pushes
 * the address, swaps the root (`main`), the title and any stylesheets the page adds, and starts it at the top. Back, and
 * Escape on a page opened this way, play the same transition backwards onto the element the page was opened from.
 *
 * Each page is a real page: loaded directly it works without the library. Scripts in a swapped-in page do not run; pages
 * set themselves up on the `morph:swap` event (detail: url, direction, kind), which fires once the new root is in place.
 * Same-document only, so it is smooth in every browser (Firefox has no cross-document View Transitions).
 * The package imports nothing from slider; on a page with the slider, disable it on morph:start and enable it on
 * morph:done (it aligns the page to a section when enabled, and Morph restores the scroll position last).
 */
import { bezier, parseDuration, parseEasing, tween, type Ease } from './ease';

export interface MorphContext {
  /** Plays fn(p) with p from 0 to 1, eased, over the morph's duration (or `ms`); instant with reduced motion. */
  play(fn: (p: number) => void, ms?: number): Promise<void>;
  duration: number;
  ease: Ease;
  /** prefers-reduced-motion, or the option. */
  still: boolean;
  /** A fixed, full-screen layer holding `cover`, at the morph's stacking level (under fixed chrome). */
  layer(cover: HTMLElement): HTMLElement;
}

/**
 * A transition: how the page being left becomes the next page's cover, and back.
 * `open` runs on the page being left: from the clicked element until the screen looks exactly like `cover` at full size; it
 * may return a cleanup that runs once the new page is in place (Reveal removes its layer then).
 * `close` runs on the page arrived at going back: the screen is covered by `layer`, a fixed copy of the cover just left; animate
 * from that look to rest onto `to`, the element the page had been opened from, and remove `layer` when it is no longer needed.
 */
export interface Transition {
  open(from: HTMLElement, cover: HTMLElement, ctx: MorphContext): Promise<void | (() => void)>;
  close(to: HTMLElement, layer: HTMLElement, ctx: MorphContext): Promise<void>;
}

export interface MorphOptions {
  /** The part of the page that is swapped. Default `main`. */
  root?: string;
  /** Links that open with a transition. Default `a[data-morph]`. */
  links?: string;
  /** A page's cover, inside its root. Default `[data-cover]`. */
  cover?: string;
  /** Transitions by name; Reveal is built in. */
  transitions?: Record<string, Transition>;
  /** The transition of a link that names none. Default `reveal`. */
  fallback?: string;
  /** ms; default the root's `--slider-duration`, else 700. */
  duration?: number;
  /** CSS timing function or an Ease; default the root's `--slider-easing`, else cubic-bezier(.7, 0, .2, 1). */
  easing?: string | Ease;
  /** Reduced motion: transitions are instant. Default: follows prefers-reduced-motion. */
  reducedMotion?: boolean;
  /** Escape goes back to where the page was opened from (or up, on a page opened directly). Default true. */
  escape?: boolean;
  /** The stacking level of the layer that carries a cover during a transition; keep it under fixed chrome. Default 9. */
  layer?: number;
  /** Where Escape goes on a page opened directly (no transition led here). Default the page's `<link rel="up">`. */
  up?: () => string | null;
  /** Attributes of `<html>` a swapped-in page brings with it (a page's own class, say). Default none. */
  htmlAttributes?: string[];
}

export interface Morph {
  /** Opens a page with a transition; `from` is the element it grows out of (default: the first morph link to it). */
  go(url: string, opts?: { kind?: string; from?: HTMLElement }): Promise<void>;
  /** Back to where this page was opened from; on a page opened directly, to its `<link rel="up">` page. */
  close(): Promise<void>;
  /** A transition is running. */
  readonly busy: boolean;
  /** Adds or replaces a transition. */
  use(name: string, t: Transition): void;
  destroy(): void;
}

interface Entry { morph?: { kind: string; from: string }; y?: number }

const strip = (u: string) => u.split('#')[0];
const same = (a: string, b: string) => strip(new URL(a, location.href).href) === strip(new URL(b, location.href).href);
const viewport = () => [document.documentElement.clientWidth, document.documentElement.clientHeight];

/** A fixed, full-screen layer holding a copy of a cover; under the page's fixed chrome. */
export function coverLayer(cover: HTMLElement, z = 9): HTMLElement {
  const layer = document.createElement('div');
  layer.setAttribute('data-morph-layer', '');
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, { position: 'fixed', inset: '0', zIndex: String(z), overflow: 'hidden', pointerEvents: 'none' });
  layer.append(cover);
  document.body.append(layer);
  return layer;
}

/** clip-path: inset() that shows `r` (a viewport rect) at k = 0 and the whole screen at k = 1. */
const insetFrom = (r: DOMRect, k: number) => {
  const [w, h] = viewport(), m = 1 - k;
  return `inset(${r.top * m}px ${(w - r.right) * m}px ${(h - r.bottom) * m}px ${r.left * m}px)`;
};

/**
 * Reveal: the source is a window onto the next page's cover (a Porthole: `[data-porthole]` inside the link, or the link itself,
 * showing the cover at full size through its box). The window grows until it is the screen; back, it shrinks onto the Porthole.
 */
export const reveal: Transition = {
  async open(from, cover, ctx) {
    const box = (from.querySelector('[data-porthole]') ?? from).getBoundingClientRect();
    const layer = ctx.layer(cover);
    layer.style.clipPath = insetFrom(box, 0);
    await ctx.play(p => { layer.style.clipPath = insetFrom(box, p); });
    return () => layer.remove();
  },
  async close(to, layer, ctx) {
    const box = (to.querySelector('[data-porthole]') ?? to).getBoundingClientRect();
    await ctx.play(p => { layer.style.clipPath = insetFrom(box, 1 - p); });
    layer.remove();
  },
};

export function morph(options: MorphOptions = {}): Morph {
  const o = { root: 'main', links: 'a[data-morph]', cover: '[data-cover]', fallback: 'reveal', escape: true, layer: 9, ...options };
  const transitions: Record<string, Transition> = { reveal, ...o.transitions };
  const rootEl = () => document.querySelector<HTMLElement>(o.root)!;
  const css = (n: string) => getComputedStyle(rootEl() ?? document.documentElement).getPropertyValue(n);
  const duration = () => o.duration ?? parseDuration(css('--slider-duration')) ?? 700;
  const ease = (): Ease => (typeof o.easing === 'function' ? o.easing : parseEasing(o.easing ?? css('--slider-easing')) ?? bezier(0.7, 0, 0.2, 1));
  const still = () => o.reducedMotion ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = (): MorphContext => {
    const ms = duration(), e = ease(), s = still();
    return {
      duration: ms, ease: e, still: s, layer: cover => coverLayer(cover, o.layer),
      play: (fn, d = ms) => new Promise(done => {
        if (s || d <= 0) { fn(1); done(); return; }
        tween(0, 1000, d, e, v => fn(v / 1000), () => done());
      }),
    };
  };

  let busy = false;
  let here = { url: location.href, state: (history.state ?? {}) as Entry };
  let up = document.querySelector<HTMLLinkElement>('link[rel="up"]')?.href ?? null;
  const restoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';

  // ---- pages: fetched once, parsed for each use ----
  const cache = new Map<string, Promise<string>>();
  const load = (url: string) => {
    const key = strip(new URL(url, location.href).href);
    if (!cache.has(key)) {
      const p = fetch(key, { credentials: 'same-origin' }).then(r => (r.ok ? r.text() : Promise.reject(new Error(`${r.status} ${key}`))));
      p.catch(() => cache.delete(key));
      cache.set(key, p);
    }
    return cache.get(key)!;
  };
  /** The page's root, its title, its stylesheets and its up link; every address in the root made absolute. */
  const parse = (html: string, url: string) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const base = new URL(url, location.href).href, abs = (v: string) => new URL(v, base).href;
    const root = doc.querySelector<HTMLElement>(o.root);
    if (!root) throw new Error(`no ${o.root} in ${url}`);
    for (const el of root.querySelectorAll<HTMLElement>('[src], [href], [srcset], [poster]')) {
      for (const a of ['src', 'href', 'poster']) {
        const v = el.getAttribute(a);
        if (v && !v.startsWith('#') && !/^[a-z]+:/i.test(v)) el.setAttribute(a, abs(v));
      }
      const set = el.getAttribute('srcset');
      if (set) el.setAttribute('srcset', set.split(',').map(s => { const [u, d] = s.trim().split(/\s+/); return [abs(u), d].filter(Boolean).join(' '); }).join(', '));
    }
    const styles = Array.from(doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')).map(l => abs(l.getAttribute('href')!));
    const upHref = doc.querySelector('link[rel="up"]')?.getAttribute('href');
    const attrs = (o.htmlAttributes ?? []).map(a => [a, doc.documentElement.getAttribute(a)] as const);
    return { root, title: doc.title, styles, up: upHref ? abs(upHref) : null, attrs };
  };
  type Page = ReturnType<typeof parse>;
  const decode = (el: Element) => Promise.race([
    Promise.all(Array.from(el.querySelectorAll('img')).map(i => i.decode().catch(() => undefined))),
    new Promise(r => setTimeout(r, 600)),
  ]);

  /** Swaps the root, the title and the stylesheets; the page then sets itself up on morph:swap. */
  const swap = async (page: Page, url: string, direction: 'forward' | 'back' | 'none', kind: string | null) => {
    const have = new Set(Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')).map(l => l.href));
    await Promise.all(page.styles.filter(h => !have.has(h)).map(h => new Promise(done => {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = h; l.onload = l.onerror = done;
      document.head.append(l);
    })));
    const root = rootEl(), next = document.importNode(page.root, true);
    for (const a of Array.from(root.attributes)) root.removeAttribute(a.name);
    for (const a of Array.from(next.attributes)) root.setAttribute(a.name, a.value);
    root.replaceChildren(...Array.from(next.childNodes));
    document.title = page.title;
    up = page.up;
    for (const [a, v] of page.attrs) { if (v === null) document.documentElement.removeAttribute(a); else document.documentElement.setAttribute(a, v); }
    root.dispatchEvent(new CustomEvent('morph:swap', { bubbles: true, detail: { url, direction, kind } }));
  };

  const event = (name: string, detail: object) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const linkTo = (url: string) => Array.from(document.querySelectorAll<HTMLAnchorElement>(o.links)).find(a => same(a.href, url)) ?? null;
  const kindOf = (a: HTMLElement | null) => (a?.dataset.morph || o.fallback);
  const coverOf = () => rootEl()?.querySelector<HTMLElement>(o.cover) ?? null;

  /** Forward: from an element on this page into `url`. push: a new history entry (false when the Forward button got here). */
  const open = async (url: string, from: HTMLElement | null, kind: string, push: boolean) => {
    const t = transitions[kind];
    const page = parse(await load(url), url);
    const cover = page.root.querySelector<HTMLElement>(o.cover);
    if (!t || !from || !cover) {
      if (push) history.pushState({}, '', url);
      here = { url: location.href, state: history.state ?? {} };
      await swap(page, url, 'none', null);
      scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const layerCover = document.importNode(cover, true);
    await decode(layerCover);
    history.replaceState({ ...(history.state ?? {}), y: scrollY }, '');
    const cleanup = await t.open(from, layerCover, ctx());
    const entry: Entry = { morph: { kind, from: location.href } };
    if (push) history.pushState(entry, '', url);
    here = { url: location.href, state: (history.state ?? entry) as Entry };
    await swap(page, url, 'forward', kind);
    scrollTo({ top: 0, behavior: 'instant' });
    cleanup?.();
  };

  /**
   * Back: from this page to the page at `url`, onto the link there that leads here. `kind`: the transition this page was
   * opened with; null (a page opened directly, Escape going up) takes the kind of that link, found once the page is in.
   */
  const back = async (url: string, left: string, kind: string | null, y: number, push = false) => {
    const page = parse(await load(url), url);
    const cover = coverOf();
    let layer: HTMLElement | null = null;
    if (cover) {
      layer = coverLayer(cover.cloneNode(true) as HTMLElement, o.layer);
      // scrolled away from the cover: it fades in over the page first
      if (scrollY > 2) { layer.style.opacity = '0'; await ctx().play(p => { layer!.style.opacity = String(p); }, Math.min(220, duration() / 3)); }
    }
    if (push) history.pushState({}, '', url);
    here = { url: location.href, state: history.state ?? {} };
    await swap(page, url, 'back', kind);
    // the place to come back to: the position saved when the page was left, else what the address names (an up link with a
    // hash: /#work-1), else the top
    const named = y ? null : document.getElementById(decodeURIComponent(new URL(url, location.href).hash.slice(1)));
    scrollTo({ top: named ? named.getBoundingClientRect().top + scrollY : y, behavior: 'instant' });
    const to = linkTo(left), t = transitions[kind ?? kindOf(to)];
    if (layer && t && to) await t.close(to, layer, ctx());
    else if (layer) { const l = layer; await ctx().play(p => { l.style.opacity = String(1 - p); }, 200); l.remove(); }
  };

  const upUrl = () => { const u = o.up?.() ?? up; return u && !same(u, location.href) ? u : null; };

  const run = async (job: () => Promise<void>, fail?: () => void) => {
    if (busy) return;
    busy = true;
    document.documentElement.setAttribute('data-morph-busy', ''); // for whatever starts during a transition (a slider: start disabled)
    event('morph:start', {});
    try { await job(); } catch (err) { console.warn('morph:', err); fail?.(); } finally {
      busy = false;
      document.documentElement.removeAttribute('data-morph-busy');
      document.querySelectorAll('[data-morph-layer]').forEach(l => l.remove());
      event('morph:done', { url: location.href });
    }
  };

  const go = (url: string, opts: { kind?: string; from?: HTMLElement } = {}) => {
    const from = opts.from ?? linkTo(url);
    return run(() => open(url, from, opts.kind ?? kindOf(from), true), () => { location.href = url; });
  };
  const close = () => {
    const p = here.state.morph;
    if (p && history.length > 1) { history.back(); return Promise.resolve(); }
    const target = upUrl(), left = location.href;
    if (!target) return Promise.resolve();
    return run(() => back(target, left, null, 0, true), () => { location.href = target; });
  };

  // ---- input ----
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.<HTMLAnchorElement>(o.links);
    if (!a || a.target === '_blank' || a.hasAttribute('download') || new URL(a.href).origin !== location.origin) return;
    e.preventDefault();
    void go(a.href, { from: a });
  };
  const onHint = (e: Event) => {
    const a = (e.target as Element).closest?.<HTMLAnchorElement>(o.links);
    if (a && new URL(a.href).origin === location.origin) load(a.href).catch(() => undefined);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!o.escape || e.key !== 'Escape' || e.defaultPrevented || busy || document.querySelector('dialog[open]')) return;
    const t = e.target as Element;
    if (t.closest?.('input, textarea, select, [contenteditable]')) return;
    if (!here.state.morph && !upUrl()) return;
    e.preventDefault();
    void close();
  };
  const onPop = (e: PopStateEvent) => {
    const left = here, arrived = { url: location.href, state: (e.state ?? {}) as Entry };
    if (same(left.url, arrived.url)) { here = arrived; return; } // only the hash moved: the page's own business
    const lp = left.state.morph, ap = arrived.state.morph;
    here = arrived;
    if (busy) { location.reload(); return; }
    if (lp && same(lp.from, arrived.url)) void run(() => back(arrived.url, left.url, lp.kind, arrived.state.y ?? 0), () => location.reload());
    else if (ap && same(ap.from, left.url)) void run(() => open(arrived.url, linkTo(arrived.url), ap.kind, false), () => location.reload());
    else void run(async () => { await swap(parse(await load(arrived.url), arrived.url), arrived.url, 'none', null); scrollTo({ top: arrived.state.y ?? 0, behavior: 'instant' }); }, () => location.reload());
  };

  document.addEventListener('click', onClick);
  document.addEventListener('pointerover', onHint, { passive: true });
  document.addEventListener('focusin', onHint);
  document.addEventListener('touchstart', onHint, { passive: true });
  document.addEventListener('keydown', onKey);
  addEventListener('popstate', onPop);
  // this page, so going back here needs no network
  load(location.href).catch(() => undefined);

  return {
    go,
    close,
    get busy() { return busy; },
    use(name, t) { transitions[name] = t; },
    destroy() {
      document.removeEventListener('click', onClick);
      document.removeEventListener('pointerover', onHint);
      document.removeEventListener('focusin', onHint);
      document.removeEventListener('touchstart', onHint);
      document.removeEventListener('keydown', onKey);
      removeEventListener('popstate', onPop);
      history.scrollRestoration = restoration;
    },
  };
}

