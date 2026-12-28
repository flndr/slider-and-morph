/**
 * The header every morph demo page shares : the name, the page, the catalogue, and a menu with every page of this
 * site and the slider's demos. It stays while Morph swaps `<main>`. Its text and veil take the colours of whatever is painted under it.
 */


/** This site's pages, in the order of the menu: [path from the site's root, name, what it shows]. */
export const PAGES: [string, string, string][] = [
  ['index.html', 'overview', 'what the morph is'],
  ['grid.html', 'grid', 'Grid · opens with Lift'],
  ['strip.html', 'strip', 'Strip · opens with Dive'],
  ['column.html', 'column', 'Column · opens with Lift'],
  ['work/atlas.html', 'a project page', 'a Cover, the project, a Porthole'],
  ['catalogue.html', 'catalogue', 'every part by its name'],
];

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function chrome() {
  // the site's root, from where this page sits (work pages are one folder down); kept absolute, as the address changes
  const root = new URL(location.pathname.includes('/work/') ? '../' : './', location.href).href;
  const here = () => location.href.split('#')[0].split('?')[0];
  // The slider's demos and the guide. Built, the three are one site (scripts/build-site.mjs): the guide at its root, the
  // slider's demos in slider/, these in morph/. Under the dev server the slider's demos run on their own port, with no guide.
  const slider = import.meta.env.DEV ? 'http://127.0.0.1:4330/' : new URL('../slider/', root).href;
  const ELSEWHERE: [string, string, string][] = [
    [`${slider}index.html`, 'slider demos', 'one gesture, one screen; page to card'],
    [`${slider}card.html`, 'page to card', 'the track effects'],
    ...(import.meta.env.DEV ? [] : [[new URL('../index.html', root).href, 'the guide', 'every part, drawn'] as [string, string, string]]),
  ];
  const item = ([href, name, what]: [string, string, string]) => `<li><a href="${esc(href)}"><b>${esc(name)}</b><span class="mono">${esc(what)}</span></a></li>`;
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="bar">
      <a class="brand" href="${root}index.html">morph</a>
      <span class="page mono" data-page-name></span>
      <a class="btn mono bar__link" href="${root}catalogue.html">catalogue</a>
      <button class="btn mono" type="button" data-menu-toggle aria-expanded="false" aria-controls="menu">menu</button>
    </header>
    <nav class="menu" id="menu" hidden aria-label="Everything">
      <div class="menu__group"><p class="mono">the morph · these demos</p><ul>${PAGES.map(([p, n, w]) => item([root + p, n, w])).join('')}</ul></div>
      <div class="menu__group"><p class="mono">elsewhere</p><ul>${ELSEWHERE.map(item).join('')}</ul></div>
    </nav>`);
  const bar = document.querySelector<HTMLElement>('.bar')!, menu = document.querySelector<HTMLElement>('#menu')!;
  const toggle = bar.querySelector<HTMLButtonElement>('[data-menu-toggle]')!;
  const show = (on: boolean) => { menu.hidden = !on; toggle.setAttribute('aria-expanded', String(on)); };
  toggle.addEventListener('click', () => show(menu.hidden));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); e.stopImmediatePropagation(); show(false); toggle.focus(); } }, true);
  document.addEventListener('click', e => { if (!menu.hidden && !(e.target as Element).closest('#menu, [data-menu-toggle]')) show(false); });
  menu.addEventListener('click', e => { if ((e.target as Element).closest('a')) show(false); });

  // the colours of whatever is painted under the header's middle (hit testing follows clip-path and transforms)
  let raf = 0;
  const paint = () => {
    raf = 0;
    const r = bar.getBoundingClientRect();
    for (const el of document.elementsFromPoint(innerWidth / 2, r.top + r.height / 2)) {
      if (el.closest('.bar, .menu')) continue;
      const cs = getComputedStyle(el), fg = cs.getPropertyValue('--fg').trim();
      if (!fg) continue;
      bar.style.setProperty('--chrome-fg', fg);
      bar.style.setProperty('--chrome-bg', cs.getPropertyValue('--bg').trim() || '#000');
      return;
    }
  };
  const repaint = () => { if (!raf) raf = requestAnimationFrame(() => { raf = requestAnimationFrame(paint); }); };
  addEventListener('scroll', repaint, { passive: true, capture: true });
  addEventListener('resize', repaint);

  /** After a swap: the page's name, the current page in the menu, the colours. */
  const refresh = () => {
    const page = PAGES.find(([p]) => root + p === here());
    bar.querySelector('[data-page-name]')!.textContent = page?.[1] ?? document.title.replace(/ · morph$/, '');
    menu.querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', a.href.split('#')[0] === here()));
    repaint();
  };
  refresh();
  return { refresh };
}
