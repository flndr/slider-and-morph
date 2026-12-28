import { expect, test, type Page } from '@playwright/test';
import { arrive, open, state } from './helpers';

const y = (page: Page) => page.evaluate(() => scrollY);
const triggers = (page: Page) => page.evaluate(() => window.ev.filter(e => e.startsWith('slider:leave')).map(e => e.split(' ').pop()));

test.describe('the mouse (drag: pointer)', () => {
  test('the page follows 1:1 and goes on past a quarter of a screen (L5)', async ({ page }) => {
    await open(page, 'duration=250', '', '/drag.html');
    await page.mouse.move(700, 600);
    await page.mouse.down();
    await page.mouse.move(700, 450, { steps: 8 });
    expect(Math.abs((await y(page)) - 150)).toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-slider-dragging'))).toBe(true);
    await page.mouse.move(700, 300, { steps: 8 });
    await page.waitForTimeout(250); // let go slowly
    await page.mouse.up();
    await arrive(page, 1);
    expect(await triggers(page)).toEqual(['drag']);
  });

  test('a short, slow drag springs back; a short, fast flick goes on (L5, G)', async ({ page }) => {
    await open(page, 'duration=250', '', '/drag.html');
    await page.mouse.move(700, 600);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(700, 600 - i * 10); await page.waitForTimeout(40); }
    await page.waitForTimeout(150);
    await page.mouse.up();
    await page.waitForFunction(() => !window.deck!.moving);
    await page.waitForTimeout(100);
    expect(await state(page)).toMatchObject({ current: 0, y: 0 });
    await page.mouse.move(700, 600);
    await page.mouse.down();
    await page.mouse.move(700, 530, { steps: 3 });
    await page.mouse.up();
    await arrive(page, 1);
  });

  test('past the first screen it stretches, capped, and springs back with one edge event (F)', async ({ page }) => {
    await open(page, 'duration=250', '', '/drag.html');
    await page.evaluate(() => {
      const w = window as unknown as { edges: string[] };
      w.edges = [];
      document.querySelector('main')!.addEventListener('slider:edge', e => w.edges.push(`${e.detail.edge}:${e.detail.trigger}`));
    });
    await page.mouse.move(700, 200);
    await page.mouse.down();
    await page.mouse.move(700, 700, { steps: 12 });
    const held = await page.evaluate(() => ({ y: scrollY, t: parseFloat(getComputedStyle(document.querySelector('main')!).translate.split(' ')[1] ?? '0'), vh: innerHeight }));
    expect(held.y).toBe(0);
    expect(held.t).toBeGreaterThan(0);
    expect(held.t).toBeLessThanOrEqual(held.vh * 0.15 + 0.5);
    await page.mouse.up();
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => ({ y: scrollY, style: document.querySelector('main')!.getAttribute('style'), edges: (window as unknown as { edges: string[] }).edges })))
      .toEqual({ y: 0, style: null, edges: ['top:drag'] });
  });

  test('a drag that starts on a link swallows its click; a plain click still follows it', async ({ page }) => {
    await open(page, 'duration=200', '', '/drag.html');
    await page.evaluate(() => window.deck!.goTo('links', { instant: true }));
    const link = (await page.locator('a.link').boundingBox())!;
    const [x, y0] = [link.x + link.width / 2, link.y + link.height / 2];
    await page.mouse.move(x, y0);
    await page.mouse.down();
    await page.mouse.move(x, y0 - 40, { steps: 4 });
    await page.mouse.move(x, y0 + 10, { steps: 4 }); // and back
    await page.waitForTimeout(200); // held still before letting go: no flick, it springs back to the same screen
    await page.mouse.up();
    await page.waitForTimeout(500);
    expect((await state(page)).current).toBe(4);
    expect(await triggers(page)).not.toContain('link');
    await page.click('a.link');
    await arrive(page, 0);
    expect(await triggers(page)).toContain('link');
  });

  test('a drag that starts on a text field does nothing', async ({ page }) => {
    await open(page, 'duration=200', '', '/drag.html');
    await page.evaluate(() => window.deck!.goTo('links', { instant: true }));
    const before = await y(page);
    const f = (await page.locator('.field').boundingBox())!;
    await page.mouse.move(f.x + 10, f.y + f.height / 2);
    await page.mouse.down();
    await page.mouse.move(f.x + 10, f.y - 120, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect(await y(page)).toBe(before);
  });

  test('the mouse does not drag where drag is off', async ({ page }) => {
    await open(page);
    await page.mouse.move(700, 600);
    await page.mouse.down();
    await page.mouse.move(700, 300, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect((await state(page)).current).toBe(0);
  });
});

test.describe('touch (CDP, Chromium only)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'touch events are dispatched through the Chrome DevTools Protocol');
  test.use({ hasTouch: true });

  test('the page follows the finger and goes on on release (E)', async ({ page }) => {
    await open(page, 'duration=250', '', '/drag.html');
    const cdp = await page.context().newCDPSession(page);
    const t = (type: 'touchStart' | 'touchMove' | 'touchEnd', yy?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: yy == null ? [] : [{ x: 400, y: yy }] });
    await t('touchStart', 600);
    for (let yy = 590; yy >= 450; yy -= 10) { await t('touchMove', yy); await page.waitForTimeout(16); }
    expect(Math.abs((await y(page)) - 150)).toBeLessThanOrEqual(2);
    for (let yy = 440; yy >= 300; yy -= 10) { await t('touchMove', yy); await page.waitForTimeout(16); }
    await t('touchEnd');
    await arrive(page, 1);
    expect(await triggers(page)).toEqual(['drag']);
  });
});
