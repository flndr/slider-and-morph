import { expect, test, type Page } from '@playwright/test';
import { arrive, open } from './helpers';

const p = (page: Page, sel: string) => page.evaluate(sel => parseFloat(getComputedStyle(document.querySelector(sel)!).getPropertyValue('--slider-p')), sel);
const root = (page: Page, v: string) => page.evaluate(v => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v)), v);

test('--slider-p is 0 in place, −1 one screen below, +1 one screen above, about −0.5 halfway (L1)', async ({ page }) => {
  await open(page, 'duration=250', '', '/progress.html');
  await page.waitForTimeout(100);
  expect(await p(page, '#values')).toBe(0);
  expect(await p(page, '#fade')).toBeCloseTo(-1, 2);
  await page.keyboard.press('ArrowDown');
  await arrive(page, 1);
  await page.waitForTimeout(100);
  expect(await p(page, '#values')).toBeCloseTo(1, 2);
  expect(await p(page, '#fade')).toBe(0);
  expect(await p(page, '#scale')).toBeCloseTo(-1, 2);
  // halfway through a slow, linear move
  await page.evaluate(() => window.deck!.set({ duration: 2400, easing: 'linear' }));
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(1200);
  const mid = await p(page, '#scale'), move = await root(page, '--slider-progress');
  expect(mid).toBeGreaterThan(-0.75);
  expect(mid).toBeLessThan(-0.25);
  expect(move).toBeGreaterThan(0.25);
  expect(move).toBeLessThan(0.75);
  await arrive(page, 2);
  await page.waitForTimeout(100);
  expect(await root(page, '--slider-progress')).toBe(1);
});

test('slides get --slider-p sideways; --slider-page runs from 0 to 1 (L1)', async ({ page }) => {
  await open(page, 'duration=200', '', '/progress.html');
  await page.waitForTimeout(100);
  expect(await root(page, '--slider-page')).toBe(0);
  await page.evaluate(() => window.deck!.goTo('slides', { instant: true }));
  await page.waitForTimeout(100);
  expect(await p(page, '#s1')).toBe(0);
  expect(await p(page, '#s2')).toBeCloseTo(-1, 2);
  await page.keyboard.press('ArrowRight');
  await arrive(page, 6, { slide: 1 });
  await page.waitForTimeout(100);
  expect(await p(page, '#s1')).toBeCloseTo(1, 2);
  expect(await p(page, '#s2')).toBe(0);
  await page.keyboard.press('End');
  await arrive(page, 7);
  await page.waitForTimeout(100);
  expect(await root(page, '--slider-page')).toBe(1);
});

test('without the option nothing is written (L1 is opt-in)', async ({ page }) => {
  await open(page);
  await page.keyboard.press('ArrowDown');
  await arrive(page, 1);
  const written = await page.evaluate(() => [
    getComputedStyle(document.documentElement).getPropertyValue('--slider-page'),
    ...Array.from(document.querySelectorAll('[data-slider-section]')).map(s => (s as HTMLElement).style.getPropertyValue('--slider-p')),
  ].join(''));
  expect(written).toBe('');
});

test('progress values are removed on destroy', async ({ page }) => {
  await open(page, 'duration=200', '', '/progress.html');
  await page.evaluate(() => window.deck!.destroy());
  const left = await page.evaluate(() => document.querySelectorAll('[style*="--slider-"]').length + (document.documentElement.getAttribute('style') ?? '').length);
  expect(left).toBe(0);
});

test('a tall section gets --slider-in, how far into it in screens; other sections do not; off without the option (L6)', async ({ page }) => {
  await open(page, 'duration=150');
  await page.evaluate(() => window.deck!.set({ progress: true }));
  const fin = () => page.evaluate(() => Object.fromEntries(Array.from(document.querySelectorAll<HTMLElement>('[data-slider-section]'))
    .map(s => [s.id, s.style.getPropertyValue('--slider-in')])));
  await page.evaluate(() => window.deck!.goTo('long', { instant: true }));
  await expect.poll(async () => (await fin()).long).toBe('0.0000');
  const others = Object.entries(await fin()).filter(([id]) => id !== 'long');
  expect(others.every(([, v]) => v === '')).toBe(true);
  // at its bottom: (height − viewport) / viewport
  const { end, start, screens } = await page.evaluate(() => {
    const el = document.getElementById('long')!, vh = document.documentElement.clientHeight;
    const start = el.getBoundingClientRect().top + scrollY;
    return { start, end: start + el.offsetHeight - vh, screens: (el.offsetHeight - vh) / vh };
  });
  await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), end);
  await expect.poll(async () => Number((await fin()).long)).toBeCloseTo(screens, 2);
  // halfway in, half of it; below the section it stays at its end
  await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), (start + end) / 2);
  await expect.poll(async () => Number((await fin()).long)).toBeCloseTo(screens / 2, 2);
  await page.evaluate(() => window.deck!.set({ progress: false }));
  expect(Object.values(await fin()).every(v => v === '')).toBe(true);
});
