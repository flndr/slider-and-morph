import { expect, test } from '@playwright/test';
import { arrive, FLICK, open, place, state, wheel } from './helpers';

test('one notch down moves one section and arrives once', async ({ page }) => {
  await open(page);
  await page.mouse.wheel(0, 100);
  await arrive(page, 1);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.ev.filter(e => e.startsWith('slider:arrive')))).toEqual(['slider:arrive 0>1 wheel']);
  await page.mouse.wheel(0, -100);
  await arrive(page, 0);
});

test('notches during a move are ignored (F3)', async ({ page }) => {
  await open(page, 'duration=700');
  await wheel(page, [100, 100, 100, 100], 120);
  await arrive(page, 1);
  await page.waitForTimeout(300);
  expect((await state(page)).current).toBe(1);
});

test('a steady wheel walks screen by screen and stops at the edge of a tall section (F3, F11)', async ({ page }) => {
  await open(page);
  // even notches 80 ms apart are one gesture with intent all the way: 0 → 1 → 2, then through the tall section to its end
  await wheel(page, Array(40).fill(100), 80);
  await page.waitForFunction(() => !window.deck!.moving);
  await page.waitForTimeout(500);
  const s = await state(page), p = await place(page, 'long');
  expect(s.current).toBe(2);
  expect(Math.abs(s.y - p.end)).toBeLessThanOrEqual(1);
  // the next gesture, after a pause, moves on
  await page.mouse.wheel(0, 100);
  await arrive(page, 3);
});

test('a trackpad flick moves exactly one section; its tail does nothing (F4)', async ({ page }) => {
  await open(page);
  await wheel(page, FLICK);
  await arrive(page, 1);
  await page.waitForTimeout(400);
  expect((await state(page)).current).toBe(1);
});

test('a second flick inside the first one\'s tail moves again (F4)', async ({ page }) => {
  await open(page);
  await wheel(page, [...FLICK, ...FLICK.slice(0, 16)]);
  await arrive(page, 2);
  await page.waitForTimeout(400);
  const s = await state(page), p = await place(page, 'long');
  expect(s.current).toBe(2);
  expect(Math.abs(s.y - p.start)).toBeLessThanOrEqual(1); // the tail did not scroll inside the tall section it arrived at
});

test('ctrl+wheel is zoom and passes through (F7)', async ({ page }) => {
  await open(page);
  const cancelled = await page.evaluate(() => !window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, ctrlKey: true, cancelable: true, bubbles: true })));
  expect(cancelled).toBe(false);
  await page.waitForTimeout(400);
  expect((await state(page)).current).toBe(0);
});

test('the wheel over a scrollable code block scrolls it; the page moves on the next gesture after its end (F12)', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.deck!.goTo('fields', { instant: true }));
  const code = page.locator('[data-code]');
  const box = (await code.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(400);
  expect(await code.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  expect((await state(page)).current).toBe(3);
  await code.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await page.waitForTimeout(300);
  await page.mouse.wheel(0, 100);
  await arrive(page, 4);
});
