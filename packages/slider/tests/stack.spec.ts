import { expect, test, type Page } from '@playwright/test';
import { open } from './helpers';

// sticky cards: each is one screen tall, so card i sits at i screens in the page, wherever it is stuck
const lands = async (page: Page, i: number) => {
  await page.waitForFunction(i => window.deck!.current === i && !window.deck!.moving, i);
  const { y, h } = await page.evaluate(() => ({ y: scrollY, h: document.documentElement.clientHeight }));
  expect(Math.abs(y - i * h)).toBeLessThanOrEqual(1);
};

const walk = async (page: Page) => {
  await open(page, 'duration=200', '', '/stack.html');
  for (let i = 1; i < 6; i++) { await page.keyboard.press('ArrowDown'); await lands(page, i); }
  for (let i = 4; i >= 0; i--) { await page.keyboard.press('ArrowUp'); await lands(page, i); }
  await page.keyboard.press('End'); await lands(page, 5);
  // the cards really are stuck: the first one still sits at the top of the viewport
  expect(await page.evaluate(() => Math.round(document.getElementById('c1')!.getBoundingClientRect().top))).toBe(0);
};

test('stacked sticky screens: every move lands on the screen\'s place in the page (L2)', async ({ page }) => {
  await walk(page);
});

test('a covered card is shaded through its --slider-p (B)', async ({ page }) => {
  await open(page, 'duration=200', '', '/stack.html');
  await page.keyboard.press('ArrowDown');
  await lands(page, 1);
  await page.waitForTimeout(100);
  const { p, shade } = await page.evaluate(() => {
    const c = document.getElementById('c1')!;
    return { p: parseFloat(getComputedStyle(c).getPropertyValue('--slider-p')), shade: parseFloat(getComputedStyle(c, '::after').opacity) };
  });
  expect(p).toBeCloseTo(1, 2);
  expect(shade).toBeCloseTo(0.6, 2);
});

for (const dpr of [1.25, 1.5]) {
  test.describe(`at device pixel ratio ${dpr}`, () => {
    test.use({ deviceScaleFactor: dpr, viewport: dpr === 1.25 ? { width: 1536, height: 864 } : { width: 1280, height: 720 } });
    test('sticky screens land within a pixel (L2)', async ({ page }) => { await walk(page); });
  });
}
