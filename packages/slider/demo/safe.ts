/**
 * How much of the bottom of the screen Safari's toolbar covers (Tom, 2026-11-07: the earlier-work pager on the home sat
 * behind it). Bands of 20 px counted from the bottom edge up: in the page (A, B, …) and fixed to the window (1, 2, …).
 * The lowest band Tom sees whole says how far the toolbar reaches; the values say what the phone reports for it.
 */
export {}; // a module: its names stay its own (viewport.ts uses the same ones)
const BANDS = 16, BAND = 20;
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
for (const list of document.querySelectorAll<HTMLElement>('[data-bands]')) {
  const page = list.dataset.bands === 'page';
  list.innerHTML = Array.from({ length: BANDS }, (_, i) =>
    `<li><b>${page ? letters[i] : i + 1}</b><span>${i * BAND}–${(i + 1) * BAND}</span></li>`).join('');
}

const probe = (p: string) => document.querySelector<HTMLElement>(`[data-p="${p}"]`)!;
const h = (p: string) => probe(p).getBoundingClientRect().height;
const px = (v: number) => `${Math.round(v * 10) / 10}`;
const list = document.querySelector('[data-values]')!;
function show() {
  const vv = visualViewport, safe = getComputedStyle(probe('safe'));
  const rows: [string, string][] = [
    ['innerHeight', px(innerHeight)],
    ['visualViewport', vv ? px(vv.height) : '–'],
    ['100svh · dvh · lvh', `${px(h('svh'))} · ${px(h('dvh'))} · ${px(h('lvh'))}`],
    ['fixed, top 0 bottom 0', px(h('fixed'))],
    ['safe area top · bottom', `${safe.paddingTop} · ${safe.paddingBottom}`],
    ['screen', `${screen.width} × ${screen.height} @${devicePixelRatio}`],
  ];
  list.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}
for (const t of ['resize', 'scroll']) addEventListener(t, show, { passive: true });
visualViewport?.addEventListener('resize', show);
setInterval(show, 500);
show();
