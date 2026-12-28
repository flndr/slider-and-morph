/**
 * Which header lets Safari 26 on iOS tint the strip behind the clock with the page's colour, live? It takes that colour
 * from an element fixed at the top edge, else from the body's background; with the demos' header (A) it stayed on the
 * colour the page opened with (Tom's iPhone, 2026-11-05). Each variant is its own page load, so Safari starts fresh.
 * Tom's iPhone: A, B, C stay on the first colour; D, E, F, H follow; G not reported. The demos' header is F now.
 */
const VARIANTS: Record<string, string> = {
  a: 'As the demos were before F: the header is fixed at the top edge, transparent, with a blur and a veil behind it.',
  b: 'The header ignores the pointer (its links and buttons do not). Safari may find what is at the edge as a tap would.',
  c: 'The header\'s box starts 6 px below the top edge; its blur and veil still reach the edge.',
  d: 'The header carries the page\'s colour itself, changing with it.',
  e: 'No header at all. Should follow, as the bottom strip does.',
  f: 'As D, but the colour is painted only under the header\'s own text, which covers it: the header looks as on the demos.',
  g: 'As A, with a 4 px strip at the top edge, above the header, in the page\'s colour.',
  h: 'As D, but the colour at 2 %: the header looks as on the demos.',
};
const COLOURS: [string, string][] = [['#6c4bff', '#fff'], ['#ff8a3d', '#0a0a0a'], ['#2ad4f5', '#0a0a0a'], ['#ff3d8b', '#0a0a0a'], ['#d7f52a', '#0a0a0a']];

const v = new URLSearchParams(location.search).get('v') ?? 'a';
const html = document.documentElement, bar = document.querySelector<HTMLElement>('.bar')!;
html.dataset.v = v in VARIANTS ? v : 'a';
document.querySelector('[data-variant]')!.textContent = `variant ${html.dataset.v.toUpperCase()}`;
document.querySelector('[data-what]')!.textContent = VARIANTS[html.dataset.v];
document.querySelector('[data-variants]')!.innerHTML = Object.keys(VARIANTS)
  .map(k => `<a href="?v=${k}"${k === html.dataset.v ? ' aria-current="page"' : ''}>${k.toUpperCase()}</a>`).join('');

let i = 0;
const paint = () => {
  const [bg, fg] = COLOURS[i % COLOURS.length];
  document.body.style.backgroundColor = bg;
  for (const el of [html, bar, document.querySelector<HTMLElement>('.edge')!]) { el.style.setProperty('--chrome-bg', bg); el.style.setProperty('--chrome-fg', fg); }
};
document.querySelector('[data-next]')!.addEventListener('click', () => { i++; paint(); });
paint();
