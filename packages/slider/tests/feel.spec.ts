import { expect, test, type Page } from '@playwright/test';
import { arrive, FLICK, open, wheel } from './helpers';

const edges = (page: Page) => page.evaluate(() => (window as unknown as { edges: string[] }).edges);
const recordEdges = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { edges: string[] };
  w.edges = [];
  document.querySelector('main')!.addEventListener('slider:edge', e => w.edges.push(`${e.detail.edge}:${e.detail.trigger}`));
});

test('one slider:edge per gesture at each of the four edges, none from a tail (L3)', async ({ page }) => {
  await open(page, 'duration=200', '', '/feel.html');
  await recordEdges(page);
  await page.keyboard.press('ArrowUp');
  expect(await page.evaluate(() => document.documentElement.dataset.sliderEdge)).toBe('top');
  await wheel(page, FLICK.map(d => -d)); // a whole flick up at the top: one edge, its tail adds none
  await page.waitForTimeout(300);
  await page.keyboard.press('End');
  await arrive(page, 4);
  await page.keyboard.press('ArrowDown');
  await page.evaluate(() => window.deck!.goTo('strip', { instant: true }));
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowRight'); await arrive(page, 3, { slide: 1 });
  await page.keyboard.press('ArrowRight'); await arrive(page, 3, { slide: 2 });
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(() => document.querySelector('[data-slider-slides]')!.getAttribute('data-slider-edge'))).toBe('right');
  expect(await edges(page)).toEqual(['top:key', 'top:wheel', 'bottom:key', 'left:key', 'right:key']);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.querySelectorAll('[data-slider-edge]').length)).toBe(0); // gone after 400 ms
});

test('a hard flick moves faster than a gentle one; keys take the full time (L4)', async ({ page }) => {
  await open(page, 'duration=800', '', '/feel.html');
  const durations = () => page.evaluate(() => (window as unknown as { d: number[] }).d);
  await page.evaluate(() => {
    const w = window as unknown as { d: number[] };
    w.d = [];
    document.querySelector('main')!.addEventListener('slider:arrive', e => w.d.push(e.detail.duration));
  });
  await wheel(page, [3, 5, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1], 30); // gentle
  await arrive(page, 1);
  await page.waitForTimeout(400);
  // hard: a strong first delta, so the strength does not depend on how fast synthetic events arrive under load
  await wheel(page, [170, 160, 150, 120, 90, 60, 40, 25, 15, 8, 4, 2, 1], 15);
  await arrive(page, 2);
  await page.waitForTimeout(400);
  await page.keyboard.press('ArrowDown');
  await arrive(page, 3);
  const [gentle, hard, key] = await durations();
  expect(gentle).toBe(800);
  expect(hard).toBeLessThan(700);
  expect(key).toBe(800);
});

test('reduced motion: moves are instant, the edge nudge does not animate (L3, L4)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'duration=800', '', '/feel.html');
  await page.keyboard.press('ArrowUp');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#top > .title')!).animationName)).toBe('none');
});
