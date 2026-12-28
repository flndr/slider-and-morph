import { expect, test } from '@playwright/test';
import { arrive, open, place, prevented, state } from './helpers';

test('on: CSS snap is lifted inline; off: the page is as it was (F10)', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.documentElement.style.scrollSnapType)).toBe('none');
  await page.evaluate(() => window.deck!.set({ when: 'not all' }));
  expect(await page.evaluate(() => document.documentElement.dataset.slider)).toBe('off');
  expect(await page.evaluate(() => document.documentElement.getAttribute('style') || '')).toBe('');
  expect(await page.evaluate(() => document.querySelector('[data-slider-slides]')!.getAttribute('style') || '')).toBe('');
  await page.evaluate(() => window.deck!.set({ when: 'all' }));
  expect(await page.evaluate(() => document.documentElement.dataset.slider)).toBe('on');
});

test('off: the wheel scrolls natively and the current section is tracked', async ({ page }) => {
  await open(page, 'duration=250&when=not%20all');
  expect(await prevented(page, { key: 'ArrowDown' })).toBe(false);
  await page.locator('#fields').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  await page.waitForFunction(() => window.deck!.current === 3);
  expect(await page.evaluate(() => window.ev.includes('slider:arrive 0>3 scroll'))).toBe(true);
  await expect(page.locator('.indicator a[href="#fields"]')).toHaveAttribute('aria-current', 'true');
});

test('destroy leaves the page as it found it (E4)', async ({ page }) => {
  await open(page);
  await page.keyboard.press('ArrowDown');
  await arrive(page, 1);
  await page.evaluate(() => window.deck!.destroy());
  const left = await page.evaluate(() => ({
    html: [...document.documentElement.attributes].map(a => a.name).filter(n => n !== 'lang'),
    // the demos menu marks this page with aria-current="page" itself: not the library's
    sections: document.querySelectorAll('[data-slider-current],[data-slider-seen],[aria-current]:not(#demos *),[aria-disabled]').length,
    tabindex: document.querySelectorAll('[data-slider-section][tabindex]').length,
    strip: document.querySelector('[data-slider-slides]')!.getAttribute('style') || '',
  }));
  expect(left).toEqual({ html: [], sections: 0, tabindex: 0, strip: '' });
  expect(await prevented(page, { key: 'ArrowDown' })).toBe(false);
});

test('a cancelled slider:leave keeps the page where it is (E3)', async ({ page }) => {
  await open(page);
  await page.evaluate(() => document.querySelector('main')!.addEventListener('slider:leave', e => e.preventDefault()));
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(350);
  const s = await state(page);
  expect(s.current).toBe(0);
  expect(s.y).toBe(0);
});

test('reduced motion: the move arrives without frames in between (F9)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'duration=600');
  await page.evaluate(() => { (window as unknown as { ys: number[] }).ys = []; addEventListener('scroll', () => (window as unknown as { ys: number[] }).ys.push(scrollY)); });
  await page.keyboard.press('ArrowDown');
  await arrive(page, 1);
  await page.waitForTimeout(200);
  const ys = await page.evaluate(() => [...new Set((window as unknown as { ys: number[] }).ys)]);
  const p = await place(page, 'slides');
  expect(ys).toEqual([p.start]);
});

test('a scroll we did not make settles on the nearest section (R3)', async ({ page }) => {
  await open(page);
  const settledAt = (id: string) => page.waitForFunction(id => Math.abs(scrollY - document.getElementById(id)!.offsetTop) < 1 && !window.deck!.moving, id);
  await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
  await settledAt('hello');
  await arrive(page, 0);
  await page.evaluate(() => scrollTo({ top: 500, behavior: 'instant' }));
  await settledAt('slides');
  await arrive(page, 1);
  expect(await page.evaluate(() => window.ev.includes('slider:arrive 0>1 settle'))).toBe(true);
});

test('settle off: an outside scroll stays where it is', async ({ page }) => {
  await open(page, 'duration=250&settle=0');
  await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
  await page.waitForTimeout(500);
  expect((await state(page)).y).toBe(300);
});

test('a scroll during a move stops it, then settles (F13)', async ({ page }) => {
  await open(page, 'duration=1500');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(200);
  await page.evaluate(() => scrollTo({ top: 2600, behavior: 'instant' }));
  await page.waitForFunction(() => !window.deck!.moving);
  await page.waitForTimeout(100);
  const s = await state(page);
  expect(s.current).toBeGreaterThanOrEqual(2); // not the section the move was going to
});
