import { expect, test } from '@playwright/test';
import { arrive, FLICK, jump, open, state, wheel } from './helpers';

const strip = '[data-slider-slides]';
const aligned = async (page: import('@playwright/test').Page, i: number) => {
  const { x, w } = await page.locator(strip).evaluate(el => ({ x: el.scrollLeft, w: el.clientWidth }));
  expect(Math.abs(x - i * w)).toBeLessThanOrEqual(1);
};

test('← → move slides; pager and buttons follow; no loop at the ends (S2, S3)', async ({ page }) => {
  await open(page);
  await jump(page, 'slides');
  await expect(page.locator('[data-slider-slide="prev"]')).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  expect((await state(page)).slide).toBe(0);
  for (let i = 1; i <= 4; i++) {
    await page.keyboard.press('ArrowRight');
    await arrive(page, 1, { slide: i });
  }
  await aligned(page, 4);
  await expect(page.locator('[data-slider-slide-to="4"]')).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('[data-slider-slide="next"]')).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(350);
  expect((await state(page)).slide).toBe(4);
  expect((await state(page)).current).toBe(1);
});

test('buttons and pager dots move slides', async ({ page }) => {
  await open(page);
  await jump(page, 'slides');
  await page.click('[data-slider-slide="next"]');
  await arrive(page, 1, { slide: 1 });
  await page.click('[data-slider-slide-to="3"]');
  await arrive(page, 1, { slide: 3 });
  await aligned(page, 3);
  await page.click('[data-slider-slide="prev"]');
  await arrive(page, 1, { slide: 2 });
  expect(await page.evaluate(() => window.ev.filter(e => e.startsWith('slider:slide-arrive')))).toEqual([
    'slider:slide-arrive 0>1 control', 'slider:slide-arrive 1>3 control', 'slider:slide-arrive 3>2 control',
  ]);
});

test('a section remembers its slide (S5)', async ({ page }) => {
  await open(page);
  await jump(page, 'slides');
  await page.keyboard.press('ArrowRight'); await arrive(page, 1, { slide: 1 });
  await page.keyboard.press('ArrowRight'); await arrive(page, 1, { slide: 2 });
  await page.keyboard.press('ArrowDown'); await arrive(page, 2);
  await page.keyboard.press('ArrowUp'); await arrive(page, 1, { slide: 2 });
  await aligned(page, 2);
});

test('a horizontal flick moves one slide; the vertical wheel still moves sections (S2, question 2A)', async ({ page }) => {
  await open(page);
  await jump(page, 'slides');
  const box = (await page.locator(strip).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await wheel(page, FLICK, 30, 'x');
  await arrive(page, 1, { slide: 1 });
  await page.waitForTimeout(300);
  expect((await state(page)).slide).toBe(1);
  await page.mouse.wheel(0, 100);
  await arrive(page, 2);
});

test('focus into an off-screen slide moves the strip there (K7)', async ({ page }) => {
  await open(page);
  await jump(page, 'slides');
  await page.evaluate(() => (document.querySelector('#slide-4 button') as HTMLElement).focus());
  await arrive(page, 1, { slide: 3 });
  await aligned(page, 3);
});

test('a cancelled slider:slide-leave keeps the slide', async ({ page }) => {
  await open(page);
  await jump(page, 'slides');
  await page.evaluate(() => document.querySelector('main')!.addEventListener('slider:slide-leave', e => e.preventDefault()));
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(350);
  expect((await state(page)).slide).toBe(0);
  await aligned(page, 0);
});

test('the slide buttons work while the library is off', async ({ page }) => {
  await open(page, 'duration=250&when=not%20all');
  await page.locator('#slides').scrollIntoViewIfNeeded();
  await page.click('[data-slider-slide="next"]');
  await page.waitForFunction(() => window.deck!.slide(1) === 1 && !document.querySelector('[data-slider-slides]')!.getAttribute('style'));
  await page.waitForTimeout(300);
  await aligned(page, 1);
});
