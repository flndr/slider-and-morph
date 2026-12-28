import { test, expect, type Page } from '@playwright/test';
import { open, arrive as aligned, wheel, FLICK } from './helpers';

/**
 * iOS (Safari, and every other iOS browser, which all run WebKit) scrolls the page in another process: a scrollTo shows
 * in scrollY, and fires its scroll event, a frame or two later. Here every scrollTo is applied 34 ms late, so the
 * library reads positions it wrote earlier, as it does on an iPhone (Tom, 2026-11-05: no move worked on his phone).
 */
const lagging = async (page: Page) => page.addInitScript(() => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const late = (fn: (...a: any[]) => void) => function (this: unknown, ...a: unknown[]) { setTimeout(() => fn.apply(this, a), 34); } as typeof window.scrollTo;
  window.scrollTo = late(window.scrollTo);
  window.scroll = late(window.scroll);
  Element.prototype.scrollTo = late(Element.prototype.scrollTo);
});

async function swipe(page: Page, from: [number, number], to: [number, number], steps = 8) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] });
  for (let i = 1; i <= steps; i++) {
    const x = from[0] + (to[0] - from[0]) * i / steps, y = from[1] + (to[1] - from[1]) * i / steps;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

/** As arrive(), once the last frames, which show 34 ms late, have landed. */
async function arrive(page: Page, i: number, opts: { slide?: number } = {}) {
  await page.waitForFunction(([i, slide]) => window.deck!.current === i && !window.deck!.moving && (slide == null || window.deck!.slide() === slide), [i, opts.slide] as const);
  await page.waitForTimeout(120);
  await aligned(page, i, opts);
}

test.beforeEach(async ({ page }) => { await lagging(page); });

test('with a lagging scroll position, a key moves one screen and back', async ({ page }) => {
  await open(page, 'duration=400');
  await page.keyboard.press('ArrowDown');
  await arrive(page, 1);
  await page.keyboard.press('ArrowUp');
  await arrive(page, 0);
  expect(await page.evaluate(() => window.ev)).toEqual(['slider:leave 0>1 key', 'slider:arrive 0>1 key', 'slider:leave 1>0 key', 'slider:arrive 1>0 key']);
});

test('with a lagging scroll position, a flick moves one screen', async ({ page }) => {
  await open(page, 'duration=400');
  await wheel(page, FLICK, 16);
  await arrive(page, 1);
});

test('with a lagging scroll position, a slide moves sideways', async ({ page }) => {
  await open(page, 'duration=300', '#slides');
  await arrive(page, 1);
  await page.keyboard.press('ArrowRight');
  await arrive(page, 1, { slide: 1 });
});

test('with a lagging scroll position, a swipe moves one screen and back', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'touch input needs Chromium (CDP)');
  await open(page, 'duration=400');
  await swipe(page, [400, 600], [400, 400]);
  await arrive(page, 1);
  await swipe(page, [400, 300], [400, 500]);
  await arrive(page, 0);
});

test('with a lagging scroll position, the page comes to rest where the move ended', async ({ page }) => {
  await open(page, 'duration=300');
  await page.keyboard.press('ArrowDown');
  await arrive(page, 1);
  await page.waitForTimeout(600); // the late scroll events and a settle have had their turn
  await arrive(page, 1);
  expect(await page.evaluate(() => window.ev.filter(e => e.includes('settle')))).toEqual([]);
});

test('with a lagging scroll position, the page follows the finger and goes on', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'touch input needs Chromium (CDP)');
  await open(page, 'duration=400', '', '/drag.html');
  const vh = await page.evaluate(() => innerHeight);
  await swipe(page, [400, vh * 0.8], [400, vh * 0.3], 12);
  await arrive(page, 1);
  await swipe(page, [400, vh * 0.3], [400, vh * 0.8], 12);
  await arrive(page, 0);
});
