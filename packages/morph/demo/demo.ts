/**
 * The morph demo (CATALOGUE.md): every page runs this one script, and no slider. The header, Morph with Lift,
 * Dive and Reveal, and on load and after every swap a Gallery wherever the page has one.
 *
 * ?open=lift|dive overrides how a gallery page's tiles open (the grid and the column lift, the strip dives).
 */
import { chrome } from './chrome';
import { dive, gallery, lift, type Gallery } from '../src/gallery';
import { morph, type Morph } from '../src/morph';

declare global { interface Window { morph: Morph } }

const header = chrome();
let galleries: Gallery[] = [];

/** Sets up whatever page is in `<main>` now. */
const setup = () => {
  galleries.forEach(g => g.destroy());
  const open = new URLSearchParams(location.search).get('open');
  galleries = Array.from(document.querySelectorAll<HTMLElement>('[data-gallery]')).map(el => {
    if (open) for (const t of el.querySelectorAll<HTMLElement>('[data-tile]')) t.dataset.morph = open;
    return gallery(el);
  });
  // Escape on a page opened directly goes up to the gallery seen last
  if (galleries.length) { try { sessionStorage.setItem('morph-up', location.href.split('#')[0]); } catch { /* private window */ } }
  header.refresh();
};

const p = morph({
  transitions: { dive, lift },
  htmlAttributes: ['class'],
  up: () => { try { return sessionStorage.getItem('morph-up'); } catch { return null; } },
});
window.morph = p; // for the tests: p.busy
setup();
document.addEventListener('morph:swap', setup);
document.addEventListener('morph:done', () => header.refresh());
