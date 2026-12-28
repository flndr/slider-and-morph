/**
 * The demo's markup (grid, strip, column and work/*.html), rendered at build time by vite.config.ts from content.ts and
 * pictures.ts. Pure strings, no DOM. A tile, a page's cover and a Porthole's view are the same markup, `cover()`: a tile is
 * the cover in miniature, so Dive and Lift end on exactly what the page starts with.
 */
import type { Project } from './content';
import { flow } from './flow';
import { pictures } from './pictures';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const pad = (n: number) => String(n).padStart(2, '0');

/** A page's first screen. `attr` adds attributes (the page's own cover carries data-cover). */
export const cover = (w: Project, i: number, n: number, attr = '') => {
  const { ground, windows } = pictures(w.slug);
  return `
<header class="cover c-${w.colour}"${attr}>
  ${ground}
  <p class="cover__tag mono">${pad(i + 1)} / ${pad(n)} · ${esc(w.kind)} · ${esc(w.year)}</p>
  ${windows}
  <p class="cover__word">${esc(w.word).replace(' ', '<br>')}</p>
  <p class="cover__hint mono" aria-hidden="true">scroll for more ↓ · Esc back</p>
</header>`;
};

/** A tile in a Gallery: the page's cover in miniature (scaled by gallery.ts), a link to the page, a caption under it. */
export const tile = (w: Project, i: number, n: number, href: string, open = 'lift') => `
<a data-tile="${w.slug}" data-morph="${open}" href="${href}" class="tile" aria-label="${esc(w.word)}, ${esc(w.kind)}, ${esc(w.year)}">
  <span data-tile-view class="tile__view" aria-hidden="true"><span data-tile-cover>${cover(w, i, n)}</span></span>
  <span class="tile__cap"><b>${esc(w.word)}</b> <span class="mono">${esc(w.kind)} · ${esc(w.year)}</span></span>
</a>`;

/** A Porthole: a window onto the next page's cover; it opens with Reveal. */
export const porthole = (w: Project, i: number, n: number, href: string) => `
<a class="porthole" data-morph="reveal" href="${href}" aria-label="Next: ${esc(w.word)}">
  <span class="porthole__label mono">next · ${pad(i + 1)} / ${pad(n)} · ${esc(w.word)} →</span>
  <span class="porthole__view" data-porthole aria-hidden="true">${cover(w, i, n)}</span>
</a>`;

/** A whole page: its cover, then what the project is. */
export const page = (w: Project, i: number, n: number, next: { work: Project; i: number; href: string }) => {
  const { main, second } = pictures(w.slug);
  const pic = (drawing: string, caption: string, cls = '') => `<figure class="work__pic${cls}">${drawing}<figcaption class="mono">${esc(caption)}</figcaption></figure>`;
  return `
${cover(w, i, n, ' data-cover')}
<article class="work">
  <div class="work__head">
    <p class="tag mono">${pad(i + 1)} / ${pad(n)} · ${esc(w.kind)} · ${esc(w.year)}</p>
    <h1 class="work__title">${esc(w.title)}</h1>
    <p class="work__lead">${esc(w.summary)}</p>
    <dl class="work__facts mono">${w.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <p class="work__invented mono">${esc(w.word)} is invented for this demo.</p>
  </div>
  ${pic(main, w.captions[0], ` c-${w.colour}`)}
  <div class="work__body">${w.parts.map(p => `
    <section class="work__part" id="${p.id}"><h2><span class="mono">#${p.id}</span> ${esc(p.title)}</h2>${p.text.map(t => `<p>${esc(t)}</p>`).join('')}</section>`).join('')}
  </div>
  <div class="work__pair">
    ${pic(second, w.captions[1], ` c-${w.colour}`)}
    ${pic(`<div class="work__flow">${flow(w.flow)}</div>`, w.captions[2])}
  </div>
  <section class="work__part work__decisions">
    <h2><span class="mono">#decisions</span> Decisions</h2>
    <ol>${w.decisions.map(d => `<li><h3>${esc(d.title)}</h3><p><b>Why.</b> ${esc(d.why)}</p><p><b>Cost.</b> ${esc(d.cost)}</p></li>`).join('')}</ol>
  </section>
  ${porthole(next.work, next.i, n, next.href)}
</article>`;
};
