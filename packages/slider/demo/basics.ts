import type { Slider, Options } from '../src/index';
import { startDemo } from './chrome';
import { pad } from './params';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const root = $('main');
const demo = startDemo();
const opts: Options = demo.opts;
let deck: Slider | null = window.deck;

const state = () => { $('[data-count]').textContent = `${pad((deck?.slide(1) ?? 0) + 1)} / 05`; };
const create = () => { deck = demo.create(); state(); };

// the event log
const log = $('[data-log]');
for (const type of ['slider:leave', 'slider:arrive', 'slider:slide-leave', 'slider:slide-arrive', 'slider:toggle'] as const) {
  root.addEventListener(type, (e: Event) => {
    const d = (e as CustomEvent).detail;
    const li = document.createElement('li');
    const what = 'enabled' in d ? (d.enabled ? 'on' : 'off')
      : 'section' in d ? `section ${pad(d.section + 1)} · slide ${d.from + 1} → ${d.to + 1} · ${d.trigger}`
      : `${pad(d.from + 1)} → ${pad(d.to + 1)} · ${d.direction} · ${d.trigger}`;
    li.innerHTML = `<span class="t">${type}</span> ${what}`;
    log.prepend(li);
    while (log.children.length > 14) log.lastElementChild!.remove();
    state();
  });
}

// settings panel
const panel = $('#panel'), toggle = $('[data-panel-toggle]'), form = $<HTMLFormElement>('[data-settings]');
const field = <T extends HTMLElement>(name: string) => form.elements.namedItem(name) as T;
const showPanel = (show: boolean) => { panel.hidden = !show; toggle.setAttribute('aria-expanded', String(show)); };
toggle.addEventListener('click', () => showPanel(panel.hidden));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { showPanel(false); toggle.focus(); } });

field<HTMLInputElement>('duration').value = String(opts.duration ?? 700);
if (opts.when) field<HTMLSelectElement>('when').value = opts.when;
if (opts.hash !== undefined) field<HTMLSelectElement>('hash').value = String(opts.hash);
if (opts.settle !== undefined) field<HTMLInputElement>('settle').checked = opts.settle;
if (opts.reducedMotion !== undefined) field<HTMLSelectElement>('motion').value = opts.reducedMotion ? 'reduce' : 'full';
if (opts.gestureGap !== undefined) field<HTMLInputElement>('gestureGap').value = String(opts.gestureGap);

const read = (): Options => {
  const v = (n: string) => field<HTMLInputElement>(n).value;
  return {
    duration: Number(v('duration')),
    easing: v('easing'),
    when: v('when'),
    hash: v('hash') === 'false' ? false : (v('hash') as 'replace' | 'push'),
    reducedMotion: v('motion') ? v('motion') === 'reduce' : undefined,
    gestureGap: Number(v('gestureGap')),
    minDelta: Number(v('minDelta')),
    settle: field<HTMLInputElement>('settle').checked,
  };
};
const outputs = () => {
  form.querySelector('[data-out="duration"]')!.textContent = `${field<HTMLInputElement>('duration').value} ms`;
  form.querySelector('[data-out="gestureGap"]')!.textContent = `${field<HTMLInputElement>('gestureGap').value} ms`;
  form.querySelector('[data-out="minDelta"]')!.textContent = `${field<HTMLInputElement>('minDelta').value} px`;
};
form.addEventListener('input', () => {
  outputs();
  const next = read();
  Object.assign(opts, next);
  deck?.set(next);
  state();
});
outputs();

const life = $('[data-lifecycle]');
life.addEventListener('click', () => {
  if (deck) { deck.destroy(); deck = null; window.deck = null; life.textContent = 'create'; }
  else { create(); life.textContent = 'destroy'; }
});

state();
