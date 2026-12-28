/**
 * What every demo page shares: the header (brand, page, state, demos menu, debug), the line indicator built from the
 * sections, the debug overlay on `d`, and the colour treatment Tom picked (B): the header, the indicator and every pager take
 * the black or white text colour of the screen or slide under them, over a blurred veil in that screen's colour.
 */
import { slider, type Slider, type Options } from '../src/index';
import { debugOverlay } from './debug';
import { optionsFromQuery, pad } from './params';

export type Group = 'start' | 'slider' | 'track' | 'reference';
/** Every page of this site, in the menu's order, by group (Tom, 2026-11-10: "a navigation where I will find everything"). */
export const DEMOS: { file: string; name: string; ideas?: string; group: Group }[] = [
  { file: 'index.html', name: 'overview', group: 'start' },
  { file: 'basics.html', name: 'basics', group: 'slider' },
  { file: 'colors.html', name: 'colours', group: 'slider' },
  { file: 'progress.html', name: 'progress values', ideas: 'A', group: 'slider' },
  { file: 'stack.html', name: 'stacked cards', ideas: 'B', group: 'slider' },
  { file: 'depth.html', name: 'depth in slides', ideas: 'C', group: 'slider' },
  { file: 'blend.html', name: 'colour blend', ideas: 'D', group: 'slider' },
  { file: 'feel.html', name: 'edges and speed', ideas: 'F G', group: 'slider' },
  { file: 'drag.html', name: 'drag', ideas: 'E F', group: 'slider' },
  { file: 'compare.html', name: 'versus CSS snap', ideas: 'H', group: 'slider' },
  { file: 'projects.html', name: 'projects', ideas: 'I', group: 'slider' },
  { file: 'indicators.html', name: 'indicators', group: 'slider' },
  { file: 'card.html', name: 'page to card', ideas: 'A–E', group: 'track' },
  { file: 'catalogue.html', name: 'catalogue', ideas: 'names', group: 'reference' },
];
const GROUPS: Record<Group, string> = { start: 'the slider · these demos', slider: 'slider', track: 'track', reference: 'reference' };
/**
 * The morph's demos and the guide. Built, the three are one site (scripts/build-site.mjs): the guide at its root, these demos
 * in slider/, the morph's in morph/, so the links are relative. Under the dev server the morph's demos run on their own port
 * and there is no guide.
 */
export const SITES = { morph: import.meta.env.DEV ? 'http://127.0.0.1:4340/' : '../morph/' };
const ELSEWHERE: [string, string, string][] = [
  [`${SITES.morph}index.html`, 'morph demos', 'Morph'],
  [`${SITES.morph}grid.html`, 'morph · grid', 'Lift'],
  [`${SITES.morph}strip.html`, 'morph · strip', 'Dive'],
  ...(import.meta.env.DEV ? [] : [['../index.html', 'the guide', 'every part, drawn'] as [string, string, string]]),
];

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export interface Demo {
  /** Options from the page and the query string; a settings panel may change them. */
  opts: Options;
  overlay: ReturnType<typeof debugOverlay>;
  /** Creates (or re-creates after destroy) the library on `<main>`. */
  create(): Slider;
  /** After Morph swapped `<main>` (another page, other sections): the indicator, the page's name, the state, the colours. */
  refresh(): void;
}

/**
 * `chrome`: where the header, indicator and pagers take their colours from.
 * `under` (default): the screen or slide physically under each of them, so the colour switches when a boundary passes under it.
 * `nearest`: the screen closest to being in place, so it switches halfway through a move, the same up and down. For pages
 * whose visible colour is not the box under the header, like the colour blend, where fixed layers blend.
 * `point`: whatever is painted at that point, the topmost element there that has colours (`--fg`). Hit testing follows
 * clip-path and overflow, so a window cut out of a screen counts only where it shows (page to card).
 */
export function startDemo(defaults: Options = {}, {
  library = true, chrome: from = 'under' as 'under' | 'nearest' | 'point', ground = true,
} = {}): Demo {
  const file = location.pathname.split('/').pop() || 'index.html';
  const here = DEMOS.find(d => d.file === file);
  const main = $('main');
  const sections = () => Array.from(main.querySelectorAll<HTMLElement>('[data-slider-section]'));

  // ---- markup: header, demos menu, indicator, debug overlay ----
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="bar">
      <a class="brand" href="./index.html">slider</a>
      <span class="mono page">${esc(here?.name ?? document.title)}</span>
      <output class="state mono" data-state aria-live="off"></output>
      <a class="btn mono bar__catalogue" href="./catalogue.html">catalogue</a>
      <button class="btn mono" type="button" data-demos-toggle aria-expanded="false" aria-controls="demos">demos</button>
      <button class="btn mono" type="button" data-debug-toggle aria-pressed="false">debug</button>
    </header>
    <nav class="demos" id="demos" hidden data-slider-native aria-label="Demos">${(Object.keys(GROUPS) as Group[]).map(g => `
      <div class="demos__group"><p class="demos__head mono">${GROUPS[g]}</p>
      <ol>${DEMOS.filter(d => d.group === g).map(d => `<li><a href="./${d.file}"${d === here ? ' aria-current="page"' : ''}><span>${esc(d.name)}</span><span class="mono">${d.ideas ?? ''}</span></a></li>`).join('')}</ol></div>`).join('')}
      <div class="demos__group"><p class="demos__head mono">elsewhere</p>
      <ol>${ELSEWHERE.map(([href, name, what]) => `<li><a href="${href}"><span>${esc(name)}</span><span class="mono">${esc(what)}</span></a></li>`).join('')}</ol></div>
    </nav>
    <nav class="indicator" aria-label="Sections" data-backdrop="right">${sections().map(s => `<a href="#${s.id}"><span>${esc(s.getAttribute('aria-label') ?? s.id)}</span></a>`).join('')}</nav>`);
  // behind an open indicator: the whole side it sits on (chrome.css). data-chrome: it takes the colours of the screen under it
  document.body.insertAdjacentHTML('beforeend', `
    <div class="edge" data-edge aria-hidden="true"></div>
    <div class="backdrop backdrop--right" data-chrome aria-hidden="true"></div>
    <div class="backdrop backdrop--bottom" data-chrome aria-hidden="true"></div>
    <div class="debug" data-debug hidden data-slider-native aria-hidden="true">
      <canvas data-debug-canvas></canvas>
      <p class="legend mono"><span class="k-move">move</span> <span class="k-inner">inner</span> <span class="k-native">native</span> <span class="k-busy">busy</span> <span class="k-tail">tail</span> <span class="k-edge">edge</span> <span class="k-small">small</span> · bar height = |delta|, line = new gesture, band = moving</p>
    </div>`);
  // links to the morph's demos (data-site="morph", data-path): beside this folder when built, on their own port under the dev server
  document.querySelectorAll<HTMLAnchorElement>('a[data-site]').forEach(a => { a.href = SITES[a.dataset.site as keyof typeof SITES] + (a.dataset.path ?? 'index.html'); });
  const bar = $('.bar');
  document.querySelectorAll('[data-header-extra]').forEach(el => bar.insertBefore(el, $('[data-demos-toggle]')));

  const overlay = debugOverlay($('[data-debug]'), $<HTMLCanvasElement>('[data-debug-canvas]'));
  const opts: Options = { ...defaults, ...optionsFromQuery() };

  // ---- state readout ----
  const state = () => {
    const deck = window.deck, out = $('[data-state]');
    if (!deck) { out.textContent = library ? 'destroyed' : ''; return; }
    if (!deck.sections.length) { out.textContent = ''; return; } // a page without screens (the catalogue)
    const s = deck.current, slides = deck.sections[s]?.querySelector('[data-slider-slides]')?.children.length ?? 0;
    out.textContent = [deck.enabled ? '' : 'off', `${pad(s + 1)} / ${pad(deck.sections.length)}`, slides ? `slide ${deck.slide() + 1} / ${slides}` : '', deck.moving ? 'moving' : '']
      .filter(Boolean).join(' · ');
  };
  for (const type of ['slider:leave', 'slider:arrive', 'slider:slide-leave', 'slider:slide-arrive', 'slider:toggle']) main.addEventListener(type, state);
  new MutationObserver(() => { overlay.moving(document.documentElement.hasAttribute('data-slider-moving')); state(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-slider-moving', 'data-slider'] });

  // ---- debug overlay: button and the d key ----
  const dbg = $('[data-debug-toggle]');
  const flip = () => dbg.setAttribute('aria-pressed', String(overlay.toggle()));
  dbg.addEventListener('click', flip);
  document.addEventListener('keydown', e => {
    const t = e.target as Element;
    if (e.key !== 'd' || e.altKey || e.ctrlKey || e.metaKey || t.closest('input, textarea, select, [contenteditable]')) return;
    flip();
  });

  // ---- demos menu ----
  const menu = $('#demos'), toggle = $('[data-demos-toggle]');
  const show = (on: boolean) => { menu.hidden = !on; toggle.setAttribute('aria-expanded', String(on)); };
  toggle.addEventListener('click', () => show(menu.hidden));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { show(false); toggle.focus(); } });
  document.addEventListener('click', e => { if (!menu.hidden && !(e.target as Element).closest('#demos, [data-demos-toggle]')) show(false); });

  // ---- B: chrome in the colours of the screen or slide under it, each element as a whole, at its own middle ----
  /** The middle of what an element shows: its box, and while it is open (hovered, focused) also its floating list and names. */
  const middle = (el: HTMLElement): [number, number] => {
    const rects = [el.getBoundingClientRect()];
    if (el.matches(':hover, :has(:focus-visible)')) el.querySelectorAll('ol, .name').forEach(n => rects.push(n.getBoundingClientRect()));
    const seen = rects.filter(r => r.width || r.height);
    if (!seen.length) return [innerHeight / 2, innerWidth / 2];
    const top = Math.min(...seen.map(r => r.top)), bottom = Math.max(...seen.map(r => r.bottom));
    const left = Math.min(...seen.map(r => r.left)), right = Math.max(...seen.map(r => r.right));
    return [(top + bottom) / 2, (left + right) / 2];
  };
  const chrome = (): [HTMLElement, number, number][] => [
    [bar, bar.getBoundingClientRect().height / 2, innerWidth / 2],
    // the indicators and pagers: one colour each, from the screen under their own middle
    ...Array.from(document.querySelectorAll<HTMLElement>('.indicator, .pager, [data-chrome]'))
      .map((el): [HTMLElement, number, number] => [el, ...middle(el)]),
  ];
  const under = (y: number, x = innerWidth / 2): { el: Element; f: number } => {
    const all = sections();
    // last first: stacked (sticky) sections paint later ones on top
    for (let i = all.length - 1; i >= 0; i--) {
      const r = all[i].getBoundingClientRect();
      if (y < r.top || y >= r.bottom) continue;
      for (const slide of all[i].querySelector('[data-slider-slides]')?.children ?? []) {
        const q = slide.getBoundingClientRect();
        if (x >= q.left && x < q.right) return { el: slide, f: (y - r.top) / r.height }; // a gradient on the screen runs through its slides
      }
      return { el: all[i], f: (y - r.top) / r.height };
    }
    return { el: document.body, f: 0 };
  };
  /** The topmost painted element at a point that has colours of its own; the chrome itself does not count. */
  const CHROME = '.bar, .indicator, .demos, [data-debug], [data-chrome], [data-edge]';
  const at = (y: number, x = innerWidth / 2): { el: Element; f: number } => {
    for (const el of document.elementsFromPoint(Math.min(innerWidth - 1, Math.max(0, x)), Math.min(innerHeight - 1, Math.max(0, y)))) {
      if (el.closest(CHROME)) continue;
      if (getComputedStyle(el).getPropertyValue('--fg').trim()) return { el, f: 0 };
    }
    return under(y, x);
  };
  /** The screen closest to being in place: its top nearest the top of the viewport (or, above it, its bottom nearest the bottom). */
  const nearest = (): { el: Element; f: number } => {
    let best: Element = document.body, bd = Infinity;
    for (const s of sections()) {
      const r = s.getBoundingClientRect(), d = r.top > 0 ? r.top : r.bottom < innerHeight ? innerHeight - r.bottom : 0;
      if (d < bd) { bd = d; best = s; }
    }
    return { el: best, f: 0 };
  };
  /** A screen's text and ground colour; a stacked card that turns from one colour to the next, at its share. */
  const colours = (hit: { el: Element; f: number }) => {
    const cs = getComputedStyle(hit.el), v = (n: string) => cs.getPropertyValue(n).trim();
    return v('--fg') ? { fg: v('--fg'), bg: v('--from') ? `color-mix(in srgb, ${v('--to')} ${(hit.f * 100).toFixed(1)}%, ${v('--from')})` : v('--bg') } : null;
  };
  let raf = 0;
  const paint = () => {
    raf = 0;
    for (const [el, y, x] of chrome()) {
      const c = colours(from === 'nearest' ? nearest() : from === 'point' ? at(y, x) : under(y, x));
      if (!c) continue;
      el.style.setProperty('--chrome-fg', c.fg);
      el.style.setProperty('--chrome-bg', c.bg);
    }
    // the screen at the bottom edge: the page's own background (a drag's rubber band shows it) and the colour the bottom
    // edge strip carries for Safari 26 on iOS to tint the strip around its toolbar with
    const c = ground ? colours(from === 'point' ? at(innerHeight - 2) : under(innerHeight - 2)) : null;
    if (c) {
      document.body.style.backgroundColor = c.bg;
      document.querySelector<HTMLElement>('[data-edge]')!.style.backgroundColor = c.bg;
    }
  };
  // `point` reads what is painted, which the library's progress values change in the same frame, written after this was
  // scheduled: it paints a frame later, and once more when the scrolling has rested (after a long instant jump Chromium's
  // first read can still see the page before it)
  let rest = 0;
  const repaint = () => {
    if (from === 'point') { clearTimeout(rest); rest = window.setTimeout(() => { if (!raf) raf = requestAnimationFrame(paint); }, 150); }
    if (!raf) raf = requestAnimationFrame(from === 'point' ? () => { raf = requestAnimationFrame(paint); } : paint);
  };
  addEventListener('scroll', repaint, { capture: true, passive: true }); // capture: the strips' own scroll too
  addEventListener('resize', repaint);
  // opening an indicator (hover, focus) moves its middle: its floating list counts now
  for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) {
    document.addEventListener(type, e => { if ((e.target as Element).closest?.('.indicator, [data-chrome]')) repaint(); });
  }

  const create = () => {
    const deck = slider(main, { ...opts, debug: overlay.push });
    window.deck = deck;
    state();
    paint();
    return deck;
  };
  const refresh = () => {
    const f = location.pathname.split('/').pop() || 'index.html';
    $('.bar .page').textContent = DEMOS.find(d => d.file === f)?.name ?? document.title;
    $('nav.indicator').innerHTML = sections().map(s => `<a href="#${s.id}"><span>${esc(s.getAttribute('aria-label') ?? s.id)}</span></a>`).join('');
    state();
    paint();
  };
  window.deck = null;
  if (library) create();
  else { state(); paint(); }
  return { opts, overlay, create, refresh };
}
