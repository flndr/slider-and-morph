/**
 * The project screens of projects.html, rendered at build time by vite.config.ts from content.ts and pictures.ts: per project a
 * strip of four slides, what it is, its two windows and how it works. Pure strings, no DOM.
 */
import { PROJECTS, type Project } from './content';
import { flow } from './flow';
import { pictures } from './pictures';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const pad = (n: number) => String(n).padStart(2, '0');

const screen = (p: Project, i: number) => {
  const { main, second } = pictures(p.slug);
  const shots = [main, second, flow(p.flow)];
  return `
  <section data-slider-section id="${p.slug}" class="screen screen--slides" aria-label="${esc(p.word)}">
    <div class="strip" data-slider-slides>
    <article class="slide project c-${p.colour}" id="${p.slug}-about">
      <p class="tag mono">${pad(i + 1)} / ${pad(PROJECTS.length)} · ${esc(p.word)} · ${esc(p.kind)} · ${esc(p.year)}</p>
      <h2 class="title">${esc(p.title)}</h2>
      <p class="note">${esc(p.summary)}</p>
      <dl class="facts mono">${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    </article>${shots.map((shot, k) => `
    <article class="slide shot c-${p.colour}" id="${p.slug}-${k + 1}">
      <figure>${shot}<figcaption class="mono">${esc(p.captions[k])}</figcaption></figure>
    </article>`).join('')}
    </div>
    <div class="pager">
      <button class="btn mono" type="button" data-slider-slide="prev" aria-label="Previous slide">←</button>
      <span class="dots">${[0, ...shots.map((_, k) => k + 1)].map(k => `<button type="button" data-slider-slide-to="${k}" aria-label="Slide ${k + 1}"></button>`).join('')}</span>
      <button class="btn mono" type="button" data-slider-slide="next" aria-label="Next slide">→</button>
    </div>
  </section>`;
};
export const screens = () => PROJECTS.map(screen).join('');
