/**
 * What this browser calls the height of the screen, live: the values the library and the demos use, the CSS viewport units,
 * the safe areas. Tom's iPhone (Safari 26, a floating toolbar) measured here, to size the screens to what is visible.
 */
const probe = (p: string) => document.querySelector<HTMLElement>(`[data-p="${p}"]`)!;
const h = (p: string) => probe(p).getBoundingClientRect().height;
const px = (v: number) => `${Math.round(v * 10) / 10}`;
const list = document.querySelector('[data-values]')!;
const inner = document.querySelector<HTMLElement>('[data-inner]')!;

function show() {
  const vv = visualViewport, safe = getComputedStyle(probe('safe')), svh = h('svh'), lvh = h('lvh');
  const toolbar = Math.abs(innerHeight - svh) < 2 ? 'shown' : Math.abs(innerHeight - lvh) < 2 ? 'hidden' : 'between';
  const rows: [string, string][] = [
    ['innerHeight', px(innerHeight)],
    ['visualViewport', vv ? `${px(vv.height)} (top ${px(vv.offsetTop)}, scale ${px(vv.scale)})` : '–'],
    ['html.clientHeight · library', px(document.documentElement.clientHeight)],
    ['100svh · demo screens', px(svh)],
    ['100dvh', px(h('dvh'))],
    ['100lvh', px(lvh)],
    ['100vh', px(h('vh'))],
    ['fixed, top 0 bottom 0', px(h('fixed'))],
    ['safe area top · bottom', `${safe.paddingTop} · ${safe.paddingBottom}`],
    ['screen', `${screen.width} × ${screen.height} @${devicePixelRatio}`],
    ['scrollY', px(scrollY)],
    ['toolbar', toolbar],
  ];
  list.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  inner.style.top = `${innerHeight - 2}px`;
}
for (const t of ['resize', 'scroll']) addEventListener(t, show, { passive: true });
visualViewport?.addEventListener('resize', show);
visualViewport?.addEventListener('scroll', show);
setInterval(show, 500);
show();
