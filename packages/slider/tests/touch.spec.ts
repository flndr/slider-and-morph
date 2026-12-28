import { expect, test, type Page } from '@playwright/test';
import { arrive, jump, open, state } from './helpers';

// touch through CDP: Chromium only
test.skip(({ browserName }) => browserName !== 'chromium', 'touch events are dispatched through the Chrome DevTools Protocol');
test.use({ hasTouch: true });

/** A swipe; `hold` keeps the finger still that long before lifting it (no speed left: no glide). */
async function swipe(page: Page, from: [number, number], to: [number, number], steps = 8, hold = 0) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] });
  for (let i = 1; i <= steps; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / steps, y = from[1] + ((to[1] - from[1]) * i) / steps;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    await page.waitForTimeout(16);
  }
  if (hold) await page.waitForTimeout(hold);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

/** Records, for every touchmove, whether the library kept it from the browser. */
const watchMoves = (page: Page) => page.evaluate(() => {
  (window as unknown as { kept: boolean[] }).kept = [];
  addEventListener('touchmove', e => (window as unknown as { kept: boolean[] }).kept.push(e.defaultPrevented), { passive: true });
});
const kept = (page: Page) => page.evaluate(() => (window as unknown as { kept: boolean[] }).kept);

test('a swipe up moves one section, a swipe down moves back (F6)', async ({ page }) => {
  await open(page);
  await swipe(page, [400, 600], [400, 400]);
  await arrive(page, 1);
  await swipe(page, [400, 300], [400, 500]);
  await arrive(page, 0);
});

test('a swipe shorter than the threshold does nothing', async ({ page }) => {
  await open(page);
  await swipe(page, [400, 600], [400, 580]);
  await page.waitForTimeout(400);
  const s = await state(page);
  expect(s.current).toBe(0);
  expect(s.y).toBe(0);
});

test('a sideways swipe on the strip moves one slide (S2)', async ({ page }) => {
  await open(page);
  await jump(page, 'slides');
  const box = (await page.locator('[data-slider-slides]').boundingBox())!;
  const y = box.y + box.height / 2;
  await swipe(page, [box.x + box.width * 0.7, y], [box.x + box.width * 0.3, y]);
  await arrive(page, 1, { slide: 1 });
});

// option A (Tom, 2026-11-05): the page never scrolls natively under a finger, so iOS keeps its toolbar and its height
test('inside a tall section the page moves under the finger, 1:1, never natively', async ({ page }) => {
  await open(page, 'duration=250', '#long');
  await arrive(page, 2);
  await watchMoves(page);
  const y0 = (await state(page)).y;
  await swipe(page, [400, 600], [400, 400], 8, 200);
  await page.waitForTimeout(200);
  const s = await state(page);
  expect(s.current).toBe(2);
  expect(Math.abs(s.y - (y0 + 200))).toBeLessThanOrEqual(1);
  expect(await kept(page)).not.toContain(false);
  await swipe(page, [400, 300], [400, 450], 8, 200);
  await page.waitForTimeout(200);
  expect(Math.abs((await state(page)).y - (y0 + 50))).toBeLessThanOrEqual(1);
});

test('inside a tall section a flick glides on after the finger lifts', async ({ page }) => {
  await open(page, 'duration=250', '#long');
  await arrive(page, 2);
  const y0 = (await state(page)).y;
  await swipe(page, [400, 600], [400, 400], 4);
  await page.waitForTimeout(600);
  const s = await state(page);
  expect(s.current).toBe(2);
  expect(s.y).toBeGreaterThan(y0 + 260);
});

test('a swipe stops at a tall section\'s end; the next swipe moves on', async ({ page }) => {
  await open(page, 'duration=250', '#long');
  await arrive(page, 2);
  // the section reaches 1.5 screens further: the second swipe would go past its end and stops there
  for (let i = 0; i < 2; i++) await swipe(page, [400, 650], [400, 50], 10, 200);
  await page.waitForTimeout(200);
  await arrive(page, 2, { at: 'end' });
  await swipe(page, [400, 600], [400, 400]);
  await arrive(page, 3);
});

test('pinched in, one finger pans the zoomed view: the library lets the browser have it', async ({ page }) => {
  await open(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await page.waitForFunction(() => (visualViewport?.scale ?? 1) > 1.5);
  await watchMoves(page);
  await swipe(page, [400, 600], [400, 400]);
  await page.waitForTimeout(400);
  expect((await state(page)).current).toBe(0);
  expect(await kept(page)).not.toContain(true);
  await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
});
