/**
 * Five indicators for the same page (Tom kept A, B, E, G and H of the first nine; the letters stay). Each is built from the sections (and the slides of the projects strip), acts as a menu
 * (hover or focus shows the names, a click goes there), and reads the library's progress values every frame.
 */
import { startDemo } from './chrome';

const VARIANTS = [
  { id: 'a', name: 'Rail', note: 'One vertical line in segments. The part you have passed fills as you go; the current screen shows its slides as small ticks.' },
  { id: 'b', name: 'Thumb', note: 'A thin track with a block that slides with the page, like a quiet scrollbar. The names sit along the track.' },
  { id: 'e', name: 'Minimap', note: 'Each screen as a bar as long as it really is, with a frame around what is in view. A long screen looks long.' },
  { id: 'g', name: 'Counter', note: 'The screen\'s number and a line that fills down the page. On hover it opens into a numbered list.' },
  { id: 'h', name: 'Next', note: 'Says what comes next, with a line that sweeps toward it. On hover it opens into the list. On the last screen: back to the top.' },
];

const pad = (k: number) => String(k).padStart(2, '0');
const sections = Array.from(document.querySelectorAll<HTMLElement>('main [data-slider-section]'));
const n = sections.length;
const label = (s: HTMLElement) => s.getAttribute('aria-label') ?? s.id;
const slidesOf = (s: HTMLElement) => Array.from(s.querySelectorAll<HTMLElement>('[data-slider-slides] > *'));

/** One item per section: the link (name, mark) and, beside it, links to its slides. */
const items = () => sections.map((s, i) => {
  const subs = slidesOf(s);
  return `<li data-i="${i}">
    <a href="#${s.id}"><span class="name">${label(s)}</span><span class="num">${pad(i + 1)}</span><span class="mark" aria-hidden="true">${pad(i + 1)}</span></a>${subs.length ? `
    <span class="subs">${subs.map((sl, j) => `<a href="#${sl.id}" tabindex="-1" data-j="${j}" aria-label="${label(s)}, slide ${j + 1}"></a>`).join('')}</span>` : ''}
  </li>`;
}).join('');

const extras: Record<string, string> = {
  b: '<span class="track" aria-hidden="true"><span class="thumb"></span></span>',
  e: '<span class="frame" aria-hidden="true"></span>',
  g: `<span class="count" aria-hidden="true"><b data-count>01</b><span>/ ${pad(n)}</span></span><span class="line" aria-hidden="true"></span>`,
  h: '<button class="next" type="button" data-next><span class="label" data-next-label></span><span class="line" aria-hidden="true"></span></button>',
};

// built before the library starts, so it finds the section links and keeps their aria-current
document.body.insertAdjacentHTML('beforeend', VARIANTS.map(v => `
  <nav class="ind ind-${v.id}" data-chrome data-backdrop="${v.id === 'h' ? 'bottom' : 'right'}" aria-label="Sections, indicator ${v.id.toUpperCase()}" style="--n: ${n}">
    ${extras[v.id] ?? ''}<ol>${items()}</ol>
  </nav>`).join('') + `
  <aside class="variants" data-slider-native aria-label="Indicator">
    <div class="row">${VARIANTS.map((v, k) => `<button type="button" data-v="${v.id}" aria-pressed="false" title="${k + 1} · ${v.name}">${v.id.toUpperCase()}</button>`).join('')}</div>
    <p class="what"><b data-vname></b> <span data-vnote></span></p>
    <label><input type="checkbox" data-ground> on black</label>
    <label>behind the names <select data-behind><option value="blur">blur</option><option value="veil">blur + veil</option></select></label>
  </aside>`);

const html = document.documentElement;
const q = new URLSearchParams(location.search);

// the long screen starts its text under the panel: the panel's height changes with the indicator's note and the window's width
const panel = document.querySelector<HTMLElement>('.variants')!;
new ResizeObserver(() => html.style.setProperty('--panel-h', `${Math.ceil(panel.getBoundingClientRect().height)}px`)).observe(panel);

// ---- the panel: which indicator, which ground ----
const choose = (id: string) => {
  const v = VARIANTS.find(x => x.id === id) ?? VARIANTS[0];
  html.dataset.variant = v.id;
  document.querySelectorAll<HTMLElement>('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v.id)));
  document.querySelector('[data-vname]')!.textContent = `${v.id.toUpperCase()} · ${v.name}.`;
  document.querySelector('[data-vnote]')!.textContent = v.note;
  const u = new URL(location.href);
  u.searchParams.set('v', v.id);
  history.replaceState(history.state, '', u);
  schedule();
};
const ground = (black: boolean) => {
  if (black) html.dataset.ground = 'black'; else delete html.dataset.ground;
  (document.querySelector('[data-ground]') as HTMLInputElement).checked = black;
  const u = new URL(location.href);
  if (black) u.searchParams.set('ground', 'black'); else u.searchParams.delete('ground');
  history.replaceState(history.state, '', u);
  dispatchEvent(new Event('resize')); // the chrome repaints its colours
};
/** What sits behind the names while they are shown: a blur, or a blur and a veil in the screen's colour (Tom compares both). */
const behind = (v: string) => {
  const veil = v === 'veil';
  if (veil) html.dataset.behind = 'veil'; else delete html.dataset.behind;
  (document.querySelector('[data-behind]') as HTMLSelectElement).value = veil ? 'veil' : 'blur';
  const u = new URL(location.href);
  if (veil) u.searchParams.set('behind', 'veil'); else u.searchParams.delete('behind');
  history.replaceState(history.state, '', u);
};
document.querySelector('[data-behind]')!.addEventListener('change', e => behind((e.target as HTMLSelectElement).value));
document.querySelectorAll<HTMLElement>('[data-v]').forEach(b => b.addEventListener('click', () => choose(b.dataset.v!)));
document.querySelector('[data-ground]')!.addEventListener('change', e => ground((e.target as HTMLInputElement).checked));
document.addEventListener('keydown', e => {
  const t = e.target as Element;
  if (e.altKey || e.ctrlKey || e.metaKey || t.closest('input, textarea, select')) return;
  const k = Number(e.key);
  if (k >= 1 && k <= VARIANTS.length) choose(VARIANTS[k - 1].id);
});

startDemo({ progress: true });

// ---- every frame something moves: copy the progress values, seen states and slide states onto the items ----
const lis = (i: number) => document.querySelectorAll<HTMLElement>(`.ind li[data-i="${i}"]`);
let raf = 0;
function schedule() { if (!raf) raf = requestAnimationFrame(update); }
function update() {
  raf = 0;
  const deck = window.deck;
  if (!deck) return;
  const vh = innerHeight, doc = html.scrollHeight;
  sections.forEach((s, i) => {
    const cs = getComputedStyle(s), p = cs.getPropertyValue('--slider-p').trim() || '0', d = cs.getPropertyValue('--slider-d').trim() || '0';
    const seen = s.hasAttribute('data-slider-seen'), h = (s.offsetHeight / vh).toFixed(3), slide = deck.slide(i);
    lis(i).forEach(li => {
      li.style.setProperty('--p', p);
      li.style.setProperty('--d', d);
      li.style.setProperty('--h', h);
      li.toggleAttribute('data-seen', seen);
      li.querySelectorAll<HTMLElement>('.subs a').forEach(a => a.setAttribute('aria-current', String(Number(a.dataset.j) === slide)));
    });
  });
  document.querySelectorAll<HTMLElement>('.ind-e').forEach(e => {
    e.style.setProperty('--top', (scrollY / doc).toFixed(4));
    e.style.setProperty('--size', (vh / doc).toFixed(4));
  });
  const c = deck.current, next = c + 1 < n ? sections[c + 1] : null;
  document.querySelectorAll('[data-count]').forEach(el => { el.textContent = pad(c + 1); });
  document.querySelectorAll('[data-next-label]').forEach(el => { el.textContent = next ? `next · ${pad(c + 2)} ${label(next)}` : 'back to the top'; });
}
document.querySelectorAll<HTMLElement>('[data-next]').forEach(b => b.addEventListener('click', () => {
  const deck = window.deck!;
  void (deck.current + 1 < n ? deck.next() : deck.goTo(0));
}));
// the library writes the progress values in its own frame; repaint once it has, not before
new MutationObserver(schedule).observe(document.querySelector('main')!, { attributes: true, attributeFilter: ['style', 'data-slider-current'], subtree: true });
addEventListener('scroll', schedule, { capture: true, passive: true });
addEventListener('resize', schedule);
for (const type of ['slider:leave', 'slider:arrive', 'slider:slide-leave', 'slider:slide-arrive']) document.querySelector('main')!.addEventListener(type, schedule);
choose(q.get('v') ?? 'a');
ground(q.get('ground') === 'black');
behind(q.get('behind') ?? 'blur');
update();
