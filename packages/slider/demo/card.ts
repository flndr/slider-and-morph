/**
 * Page to card (Tom 2026-11-10: all five variations): superwhisper.com's page that
 * shrinks to a card as you scroll, in five variations. Each is a track: a stage (a full-screen picture, sticky) and two stops.
 * The CSS reads --track-t, how far into the track in screens (src/track.css).
 *
 * Step (default): the stage and two empty sections are the track's three sections; one gesture moves one stop, and the
 * stage's own --slider-p is t (the library measures sticky sections where they sit, L2).
 * Scrub (?mode=scrub, key s): the track is one tall section that the wheel scrolls through; its --slider-in (L6) is t.
 *
 * Windows are drawn with clip-path, or with transforms only (?draw=scale): the box scaled, its content scaled back.
 * ?radius=18 gives superwhisper's corners (clip only).
 */
import { tracks } from '../src/track';
import { startDemo } from './chrome';
import { PROJECTS } from './content';
import { pad } from './params';
import { pictures } from './pictures';

const q = new URLSearchParams(location.search);
const mode = q.get('mode') === 'scrub' ? 'scrub' : 'step';
const radius = Math.max(0, Number(q.get('radius')) || 0);
const draw = q.get('draw') === 'scale' && !radius ? 'scale' : 'clip';
const root = document.documentElement;
root.dataset.mode = mode;
root.dataset.windowDraw = draw;
root.style.setProperty('--window-radius', `${radius}px`);

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
// the seven invented projects (content.ts) by slug, each with its number
const P = Object.fromEntries(PROJECTS.map((p, i) => [p.slug, { ...p, i }]));
const n = PROJECTS.length;
const word = (slug: string) => esc(P[slug].word).replace(' ', '<br>');

/** A project's full-screen picture: its colour, its ground of lines, its giant word, its two windows. */
const pic = (slug: string, cls: string) => {
  const { ground, windows } = pictures(slug);
  return `
  <div class="pic c-${P[slug].colour} ${cls}">
    ${ground}
    <p class="pic__word" aria-hidden="true">${word(slug)}</p>
    <div class="pic__shots">${windows}</div>
  </div>`;
};
/** A project's text: number, kind and year, title, summary. */
const text = (slug: string, cls: string) => {
  const p = P[slug];
  return `<div class="ctext ${cls}"><p class="tag mono">${pad(p.i + 1)} / ${pad(n)} · ${esc(p.kind)} · ${esc(p.year)}</p><h2 class="ctext__h">${esc(p.title)}</h2><p class="ctext__s">${esc(p.summary)}</p></div>`;
};
/** A window onto a full-screen picture (card.css: .win). */
const win = (cls: string, inner: string) => `<div class="win ${cls}" data-window><div class="win__in" data-window-in>${inner}</div></div>`;
/** The sun gradient with a giant word across the screen (D's picture before it splits). */
const sun = `<div class="sunpic"><p class="pic__word sunpic__word" aria-hidden="true">Seven ideas</p></div>`;

const TRACKS: [id: string, name: string, inner: string][] = [
  ['a', 'card', `
    ${win('a-win', pic('ledger', 'a-pic'))}
    <p class="a-cap mono">${pad(P.ledger.i + 1)} / ${pad(n)} · ${esc(P.ledger.kind)} · ${esc(P.ledger.year)} · ${esc(P.ledger.title)}</p>`],
  ['b', 'zoom out', `
    <div class="b-row">${PROJECTS.map(p => `<div class="b-tile">${pic(p.slug, 'b-pic')}<p class="b-name" aria-hidden="true">${esc(p.word)}</p></div>`).join('')}</div>`],
  ['c', 'beside', `
    ${text('harbor', 'c-text c-t1')}${text('orchard', 'c-text c-t2')}
    ${win('c-win', `<div class="c-pics">${pic('harbor', 'c-pic')}${pic('orchard', 'c-pic c-pic--next')}</div>`)}`],
  ['d', 'split', `
    <div class="d-base">${sun}</div>
    ${['atlas', 'field-notes', 'signal'].map((slug, k) => win(`d-win d-win--${k}`, `${sun}<div class="d-proj">${pic(slug, 'd-pic')}</div>`)).join('')}`],
  ['e', 'grow', `
    ${text('kiln', 'e-text')}
    ${win('e-win', pic('kiln', 'e-pic'))}`],
];

const track = ([id, name, inner]: (typeof TRACKS)[number]) => {
  const L = id.toUpperCase();
  return `
  <div class="track" data-track="${id}">
    <section data-slider-section data-track-stage id="${id}" class="stage stage--${id}" aria-label="${L} · ${name}">${inner}
    </section>
    <section data-slider-section data-track-step id="${id}-1" class="step" aria-label="${L} · stop 1"></section>
    <section data-slider-section data-track-step id="${id}-2" class="step" aria-label="${L} · stop 2"></section>
  </div>`;
};
document.querySelector('#start')!.insertAdjacentHTML('afterend', TRACKS.map(track).join(''));

// scrub: the track is the section (a tall one), the stage and the stops are only its content (the library's Track)
tracks(document, mode);

// the mode in words, and the switches on the first and last screen
const url = (k: string, v: string | null) => {
  const u = new URLSearchParams(location.search);
  if (v === null) u.delete(k); else u.set(k, v);
  const s = u.toString();
  return `./card.html${s ? `?${s}` : ''}`;
};
document.querySelector('[data-mode-text]')!.textContent = mode === 'step'
  ? 'One gesture plays one stop: a wheel notch, a flick, a swipe, ↓ or Space.'
  : 'The picture follows the wheel through each track; at a track’s end the next gesture moves on. ↓ scrolls a line, Space most of a screen.';
const pick = (label: string, opts: [string, string, boolean][]) =>
  `${label} ${opts.map(([t, href, on]) => `<a href="${href}"${on ? ' aria-current="true"' : ''}>${t}</a>`).join(' / ')}`;
for (const el of document.querySelectorAll('[data-switches]')) {
  el.innerHTML = [
    pick('mode', [['step', url('mode', null), mode === 'step'], ['scrub', url('mode', 'scrub'), mode === 'scrub']]) + ' (s)',
    pick('draw', [['clip', url('draw', null), draw === 'clip'], ['scale', url('draw', 'scale'), draw === 'scale']]),
    pick('corners', [['square', url('radius', null), !radius], ['18 px', url('radius', '18'), !!radius]]),
    'keys 1–5 jump · d debug',
  ].join(' · ');
}

startDemo({ progress: true }, { chrome: 'point' });
const deck = () => window.deck!;

// the header names the track in view
const label = document.querySelector<HTMLElement>('.bar .page')!;
const here = () => deck().sections[deck().current]?.closest<HTMLElement>('.track');
const name = () => {
  const t = here(), tr = t && TRACKS.find(x => x[0] === t.dataset.track);
  label.textContent = `page to card${tr ? ` · ${tr[0].toUpperCase()} ${tr[1]}` : ''} · ${mode}`;
};
document.querySelector('main')!.addEventListener('slider:arrive', name);
name();

// keys: 1–5 jump to a track, s switches the mode (in place)
document.addEventListener('keydown', e => {
  const t = e.target as Element;
  if (e.altKey || e.ctrlKey || e.metaKey || t.closest('input, textarea, select, [contenteditable]')) return;
  const k = Number(e.key);
  if (k >= 1 && k <= TRACKS.length) { e.preventDefault(); void deck().goTo(TRACKS[k - 1][0]); }
  if (e.key === 's') location.href = url('mode', mode === 'step' ? 'scrub' : null) + `#${here()?.dataset.track ?? 'start'}`;
});

// debug (d): t of the track in view and the frame times of the last second, while the overlay is open
const box = document.querySelector<HTMLElement>('[data-debug]')!;
box.insertAdjacentHTML('beforeend', '<p class="legend mono frames" data-frames></p>');
const out = box.querySelector<HTMLElement>('[data-frames]')!;
const gaps: [number, number][] = [];
let raf = 0, last = 0;
const tick = (now: number) => {
  if (box.hidden) { raf = 0; last = 0; gaps.length = 0; return; }
  if (last) gaps.push([now, now - last]);
  last = now;
  while (gaps.length && now - gaps[0][0] > 1000) gaps.shift();
  const worst = Math.max(0, ...gaps.map(g => g[1])), mean = gaps.reduce((s, g) => s + g[1], 0) / (gaps.length || 1);
  const t = here(), stage = t?.querySelector('.stage');
  out.textContent = `${t ? `${t.dataset.track!.toUpperCase()} t ${Number(getComputedStyle(stage!).getPropertyValue('--track-t')).toFixed(2)} · ` : ''}${draw} · last second: ${gaps.length} frames, mean ${mean.toFixed(1)} ms, worst ${worst.toFixed(1)} ms`;
  raf = requestAnimationFrame(tick);
};
new MutationObserver(() => { if (!box.hidden && !raf) raf = requestAnimationFrame(tick); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
