import { expect, test } from '@playwright/test';
import { arrive, IDS, jump, open, place } from './helpers';

test('a resize keeps the current section aligned (R1)', async ({ page }) => {
  await open(page);
  await jump(page, 'fields');
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.waitForTimeout(400);
  await arrive(page, 3);
  await page.setViewportSize({ width: 1440, height: 963 });
  await page.waitForTimeout(400);
  await arrive(page, 3);
});

for (const dpr of [1.25, 1.5]) {
  test.describe(`at device pixel ratio ${dpr} (browser zoom)`, () => {
    // a 1920 × 1080 screen at 125 % and 150 %
    test.use({ deviceScaleFactor: dpr, viewport: dpr === 1.25 ? { width: 1536, height: 864 } : { width: 1280, height: 720 } });
    test('every section and slide lands within a pixel (R1)', async ({ page }) => {
      await open(page);
      await page.evaluate(() => window.deck!.goTo(1)); await arrive(page, 1);
      await page.keyboard.press('ArrowRight'); await arrive(page, 1, { slide: 1 });
      const { x, w } = await page.locator('[data-slider-slides]').evaluate(el => ({ x: el.scrollLeft, w: el.clientWidth }));
      expect(Math.abs(x - w)).toBeLessThanOrEqual(1);
      // each section by an animated move from the one above: start of every section, the page end for the short last one
      for (let i = 2; i < IDS.length; i++) {
        await page.evaluate(i => window.deck!.goTo(i), i);
        await arrive(page, i);
      }
      const end = await place(page, 'end');
      expect(Math.abs(end.y - end.start)).toBeLessThanOrEqual(1);
    });
  });
}
