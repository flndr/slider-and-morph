import { expect, test, type Page } from '@playwright/test';
import { arrive, open, place } from './helpers';

/** The colour on screen: the current slide's background where there is one, else the section's (a gradient for the tall one). */
const colour = (page: Page) => page.evaluate(() => {
  const s = window.deck!.sections[window.deck!.current];
  const el = s.querySelector<HTMLElement>('[data-slider-slides] > [data-slider-current]') ?? s;
  const cs = getComputedStyle(el);
  return cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.backgroundColor;
});

test('the colour demo: every screen and slide its own colour, walked without an error', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await open(page, 'duration=250', '', '/colors.html');
  const seen = [await colour(page)];
  await page.mouse.wheel(0, 100); await arrive(page, 1);
  seen.push(await colour(page));
  for (let i = 1; i <= 4; i++) { await page.keyboard.press('ArrowRight'); await arrive(page, 1, { slide: i }); seen.push(await colour(page)); }
  await page.keyboard.press('ArrowRight'); // the last slide: nothing
  await page.waitForTimeout(350);
  expect(await page.evaluate(() => window.deck!.slide())).toBe(4);
  for (let i = 2; i <= 6; i++) { await page.evaluate(i => window.deck!.goTo(i), i); await arrive(page, i); seen.push(await colour(page)); }
  expect(new Set(seen).size).toBe(seen.length); // 7 screens + 4 more slides, 11 different colours
  // up from ink into paper, from blue up to slides at slide 5, and into the tall screen from below: its bottom
  await page.evaluate(() => window.deck!.goTo('blue', { instant: true }));
  await page.keyboard.press('ArrowUp'); await arrive(page, 1, { slide: 4 });
  await page.evaluate(() => window.deck!.goTo('paper', { instant: true }));
  await page.keyboard.press('ArrowUp'); await arrive(page, 3, { at: 'end' });
  const tall = await place(page, 'tall');
  expect(tall.end - tall.start).toBeGreaterThan(0);
  await page.keyboard.press('d');
  await page.keyboard.press('d');
  expect(errors).toEqual([]);
});

test('the header, indicator and pager take the colours of the screen under them; the header has a blurred veil (B)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // instant moves, no colour transition to wait for
  await open(page, 'duration=250', '', '/colors.html');
  const BLACK = 'rgb(10, 10, 10)', WHITE = 'rgb(255, 255, 255)';
  const fg = async () => { await page.waitForTimeout(100); return page.evaluate(() => ['.bar', '.indicator'].map(s => getComputedStyle(document.querySelector(s)!).color)); };
  const veil = () => page.evaluate(() => getComputedStyle(document.querySelector('.bar')!, '::after').backgroundColor);
  expect(await fg()).toEqual([BLACK, BLACK]); // lime
  await page.evaluate(() => window.deck!.goTo('blue')); await arrive(page, 2);
  expect(await fg()).toEqual([WHITE, WHITE]);
  await page.evaluate(() => window.deck!.goTo('slides')); await arrive(page, 1);
  expect(await fg()).toEqual([BLACK, BLACK]); // cyan: black, not the red an inversion gave
  await page.keyboard.press('ArrowRight'); await arrive(page, 1, { slide: 1 });
  expect(await fg()).toEqual([WHITE, WHITE]); // violet
  expect(await page.locator('.pager').evaluate(el => getComputedStyle(el).color)).toBe(WHITE);
  const bar = await page.evaluate(() => {
    const b = document.querySelector('.bar')!;
    return { blend: getComputedStyle(b).mixBlendMode, blur: getComputedStyle(b, '::before').backdropFilter, veil: getComputedStyle(b, '::after').backgroundColor };
  });
  expect(bar).toEqual({ blend: 'normal', blur: 'blur(16px)', veil: expect.stringContaining('0.72') });
  // in the tall screen the veil follows the gradient
  await page.evaluate(() => window.deck!.goTo('tall')); await arrive(page, 3);
  await page.waitForTimeout(100);
  const top = await veil();
  await page.evaluate(() => { const t = document.getElementById('tall')!; scrollTo({ top: t.offsetTop + t.offsetHeight - innerHeight, behavior: 'instant' }); });
  await page.waitForTimeout(200);
  expect(await veil()).not.toBe(top);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the slides screen runs edge to edge', async ({ page }) => {
    await open(page, 'duration=250', '', '/colors.html');
    await page.evaluate(() => window.deck!.goTo('slides', { instant: true }));
    const { strip, vw } = await page.evaluate(() => ({ strip: document.querySelector('.strip')!.getBoundingClientRect().width, vw: document.documentElement.clientWidth }));
    expect(strip).toBe(vw);
  });
});
