import { expect, test } from '@playwright/test';
import { arrive, jump, open, place, state } from './helpers';

test('loading with a hash lands there at once (A2)', async ({ page }) => {
  await open(page, 'duration=250', '#fields');
  await arrive(page, 3);
  expect(await page.evaluate(() => window.ev.length)).toBe(0); // instant, no move events on load
});

test('loading with a slide id opens its section on that slide (A2)', async ({ page }) => {
  await open(page, 'duration=250', '#slide-3');
  await arrive(page, 1, { slide: 2 });
});

test('loading with a heading inside a tall section brings it under the bar (A2)', async ({ page }) => {
  await open(page, 'duration=250', '#long-end');
  await page.waitForFunction(() => window.deck!.current === 2 && !window.deck!.moving);
  const { top, pad } = await page.evaluate(() => ({ top: document.getElementById('long-end')!.getBoundingClientRect().top, pad: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) }));
  const p = await place(page, 'long');
  // at the scroll padding, unless the section's end comes first
  if (Math.abs(p.y - p.end) > 1) expect(Math.abs(top - pad)).toBeLessThanOrEqual(1);
  expect(top).toBeGreaterThanOrEqual(pad - 1);
});

test('links move, and the hash is replaced without history entries (A1, A3 replace)', async ({ page }) => {
  await open(page);
  await jump(page, 'links');
  const before = await page.evaluate(() => history.length);
  await page.click('.linklist a[href="#fields"]');
  await arrive(page, 3);
  expect((await state(page)).hash).toBe('#fields');
  expect(await page.evaluate(() => history.length)).toBe(before);
  await page.keyboard.press('Home');
  await arrive(page, 0);
  expect((await state(page)).hash).toBe(''); // the first section keeps a clean URL
});

test('a data-slider-to button moves', async ({ page }) => {
  await open(page);
  await jump(page, 'links');
  await page.click('[data-slider-to="events"]');
  await arrive(page, 4);
});

test('a link to a slide in another section', async ({ page }) => {
  await open(page);
  await jump(page, 'links');
  await page.click('.linklist a[href="#slide-3"]');
  await arrive(page, 1, { slide: 2 });
  expect((await state(page)).hash).toBe('#slide-3');
});

test('hash push: back and forward walk the screens (A3 push, A4)', async ({ page }) => {
  await open(page, 'duration=250&hash=push');
  const before = await page.evaluate(() => history.length);
  await page.keyboard.press('ArrowDown'); await arrive(page, 1);
  await page.keyboard.press('ArrowDown'); await arrive(page, 2);
  expect(await page.evaluate(() => history.length)).toBe(before + 2);
  await page.evaluate(() => history.back());
  await arrive(page, 1);
  await page.evaluate(() => history.forward());
  await arrive(page, 2);
});

test('hash off leaves the URL alone', async ({ page }) => {
  await open(page, 'duration=250&hash=false');
  await page.keyboard.press('ArrowDown');
  await arrive(page, 1);
  expect((await state(page)).hash).toBe('');
});

test('a hash typed into the address moves there (A4)', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { location.hash = '#events'; });
  await arrive(page, 4);
});
