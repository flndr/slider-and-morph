import { expect, type Page } from '@playwright/test';
import type { Slider } from '../src/index';

declare global { interface Window { deck: Slider | null; ev: string[] } }

/** Section ids of the demo, in order. */
export const IDS = ['hello', 'slides', 'long', 'fields', 'events', 'links', 'end'];

/** Opens a demo page with query options (default: short moves) and starts recording events in window.ev. */
export async function open(page: Page, query = 'duration=250', hash = '', path = '/basics.html') {
  await page.goto(`${path}?${query}${hash}`);
  // a page without the library (compare.html) sets window.deck to null
  await page.waitForFunction(() => 'deck' in window && (window.deck === null || document.documentElement.hasAttribute('data-slider')));
  await page.evaluate(() => {
    window.ev = [];
    for (const t of ['slider:leave', 'slider:arrive', 'slider:slide-leave', 'slider:slide-arrive']) {
      document.querySelector('main')!.addEventListener(t, e => {
        const d = (e as CustomEvent).detail;
        window.ev.push(`${t} ${d.from}>${d.to} ${d.trigger}`);
      });
    }
  });
  await page.mouse.move(400, 300);
}

export const state = (page: Page) => page.evaluate(() => ({
  current: window.deck!.current, slide: window.deck!.slide(), moving: window.deck!.moving, y: scrollY, hash: location.hash,
}));

/** Where a section starts and (if tall) ends, clamped to the page end, as the library computes it. */
export const place = (page: Page, id: string) => page.evaluate(id => {
  const el = document.getElementById(id)!, r = el.getBoundingClientRect(), vh = document.documentElement.clientHeight;
  const max = document.documentElement.scrollHeight - vh;
  return { start: Math.min(max, r.top + scrollY), end: Math.min(max, r.top + scrollY + Math.max(0, r.height - vh)), y: scrollY };
}, id);

/** Waits until a move has arrived at section `i` (and slide), then checks the page is aligned to its start or end. */
export async function arrive(page: Page, i: number, opts: { slide?: number; at?: 'start' | 'end' } = {}) {
  await page.waitForFunction(([i, slide]) => window.deck!.current === i && !window.deck!.moving && (slide == null || window.deck!.slide() === slide), [i, opts.slide] as const);
  const p = await place(page, await page.evaluate(i => window.deck!.sections[i].id, i));
  expect(Math.abs(p.y - p[opts.at ?? 'start'])).toBeLessThanOrEqual(1);
}

/** Sends wheel events with a pause between them: a list of deltas is one synthetic gesture. */
export async function wheel(page: Page, deltas: number[], every = 30, axis: 'x' | 'y' = 'y') {
  for (const d of deltas) {
    await page.mouse.wheel(axis === 'x' ? d : 0, axis === 'y' ? d : 0);
    await page.waitForTimeout(every);
  }
}

/** A trackpad flick: a short rise, then a decay over about a second. */
export const FLICK = [3, 10, 28, 55, 70, 66, 60, 54, 48, 43, 38, 34, 30, 27, 24, 21, 19, 17, 15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 1];

/** Dispatches a synthetic event on the focused element (or body) and tells whether the library prevented it. */
type Key = { key: string; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; repeat?: boolean };
export const prevented = (page: Page, init: Key) => page.evaluate((init: Key) => {
  const t = (document.activeElement ?? document.body) as HTMLElement;
  return !t.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
}, init);

export const jump = (page: Page, id: string) => page.evaluate(id => window.deck!.goTo(id, { instant: true }), id);
