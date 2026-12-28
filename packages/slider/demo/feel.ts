import type { EdgeDetail, MoveDetail, SlideDetail } from '../src/index';
import { startDemo } from './chrome';

startDemo({ fast: 0.55 });
const main = document.querySelector('main')!;

// each screen and slide shows how long the move into it took, and by what
const show = (host: HTMLElement, d: MoveDetail | SlideDetail) => {
  const out = host.querySelector<HTMLElement>('[data-duration]');
  if (out) out.textContent = `${d.duration} ms`;
  out?.setAttribute('title', `by ${d.trigger}`);
};
main.addEventListener('slider:arrive', e => show(e.detail.toSection, e.detail));
main.addEventListener('slider:slide-arrive', e => show(e.detail.toSlide, e.detail));

// an edge: say which, on the screen where it happened
let timer = 0;
main.addEventListener('slider:edge', (e: CustomEvent<EdgeDetail>) => {
  const deck = window.deck!;
  const out = deck.sections[deck.current].querySelector<HTMLElement>('[data-edge]');
  if (!out) return;
  out.textContent = `edge: ${e.detail.edge} · by ${e.detail.trigger}`;
  clearTimeout(timer);
  timer = window.setTimeout(() => { out.textContent = ''; }, 1600);
});
