import { startDemo } from './chrome';

/*
 * The blend is the page's own background colour, worked out here every frame: each screen's colour over the one before,
 * as far as it has come in (1 + its --slider-p). It used to be a stack of fixed full-screen layers fading by opacity, which
 * looks the same, but Safari 26 on iOS tints its status bar and toolbar from the page (a fixed element at an edge, else
 * the body's background, which it follows live) and stayed on the colour it saw first (Tom's iPhone, 2026-11-05).
 */
const screens = Array.from(document.querySelectorAll<HTMLElement>('main .blend'));
const hex = (s: string) => { const h = s.trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const colours = screens.map(s => hex(getComputedStyle(s).getPropertyValue('--bg')));
// under the first screen: the body's own colour, read before the first paint replaces it
const ground = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number);

let raf = 0, painted = '';
const paint = () => {
  raf = 0;
  let c = ground;
  screens.forEach((s, i) => {
    const a = Math.min(1, Math.max(0, 1 + (parseFloat(s.style.getPropertyValue('--slider-p')) || 0)));
    c = c.map((v, k) => v + (colours[i][k] - v) * a);
  });
  const v = `rgb(${c.map(Math.round).join(' ')})`;
  if (v === painted) return;
  document.body.style.backgroundColor = painted = v;
  // the header carries the blend too (painted only under its text): Safari tints the strip behind the clock with it
  document.querySelector<HTMLElement>('.bar')?.style.setProperty('background-color', v);
  document.querySelector<HTMLElement>('[data-edge]')?.style.setProperty('background-color', v); // and the bottom edge strip
};
const schedule = () => { if (!raf) raf = requestAnimationFrame(paint); };

// the header follows the blend and switches halfway through a move, the same going up and going down
startDemo({ progress: true }, { chrome: 'nearest', ground: false }); // the ground is the blend, painted here
// the library writes the progress values in its own frame; paint once it has
new MutationObserver(schedule).observe(document.querySelector('main')!, { attributes: true, attributeFilter: ['style'], subtree: true });
addEventListener('resize', schedule);
paint();
