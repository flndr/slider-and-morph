import { expect, test, type Page } from '@playwright/test';
import { FLICK, open, wheel } from './helpers';

/** A window's visible box: x, y, width, height as fractions of the stage. */
type Box = [number, number, number, number];
const W3 = 1 / 3, DW = (1 - 0.1 - 0.05) / 3; // split: thirds at rest, three cards at 5 % margins and 2.5 % gaps
const FULL: Box = [0, 0, 1, 1];

/** Per track and stop, the windows and the boxes they show, at 1280 × 800 and at 390 × 844 (card.css). */
const DESK: Record<string, [string, Box][][]> = {
  a: [[['.a-win', FULL]], [['.a-win', [0.21, 0.16, 0.58, 0.68]]], [['.a-win', [0.21, 0.16, 0.58, 0.68]]]],
  b: [[['.b-tile:nth-child(2)', FULL]], [['.b-tile:nth-child(2)', [0.37, 0.37, 0.26, 0.26]]], [['.b-tile:nth-child(3)', FULL]]],
  c: [[['.c-win', FULL]], [['.c-win', [0.48, 0.14, 0.47, 0.72]]], [['.c-win', [0.48, 0.14, 0.47, 0.72]]]],
  d: [
    [['.d-win--0', [0, 0, W3, 1]], ['.d-win--1', [W3, 0, W3, 1]], ['.d-win--2', [2 * W3, 0, W3, 1]]],
    [['.d-win--0', [0.05, 0.16, DW, 0.68]], ['.d-win--1', [0.05 + DW + 0.025, 0.16, DW, 0.68]], ['.d-win--2', [0.05 + 2 * (DW + 0.025), 0.16, DW, 0.68]]],
    [['.d-win--0', [0.05, 0.16, DW, 0.68]], ['.d-win--1', [0.05 + DW + 0.025, 0.16, DW, 0.68]], ['.d-win--2', [0.05 + 2 * (DW + 0.025), 0.16, DW, 0.68]]],
  ],
  e: [[['.e-win', [0.5, 0.2, 0.45, 0.6]]], [['.e-win', FULL]], [['.e-win', FULL]]],
};
const PH = (1 - 0.2 - 0.05) / 3; // split on a phone: three rows
const PHONE: Record<string, [string, Box][][]> = {
  a: [[['.a-win', FULL]], [['.a-win', [0.04, 0.2, 0.92, 0.56]]], [['.a-win', [0.04, 0.2, 0.92, 0.56]]]],
  b: [[['.b-tile:nth-child(2)', FULL]], [['.b-tile:nth-child(2)', [0.25, 0.25, 0.5, 0.5]]], [['.b-tile:nth-child(3)', FULL]]],
  c: [[['.c-win', FULL]], [['.c-win', [0.04, 0.5, 0.92, 0.4]]], [['.c-win', [0.04, 0.5, 0.92, 0.4]]]],
  d: [
    [['.d-win--0', [0, 0, 1, W3]], ['.d-win--1', [0, W3, 1, W3]], ['.d-win--2', [0, 2 * W3, 1, W3]]],
    [['.d-win--0', [0.04, 0.1, 0.92, PH]], ['.d-win--1', [0.04, 0.1 + PH + 0.025, 0.92, PH]], ['.d-win--2', [0.04, 0.1 + 2 * (PH + 0.025), 0.92, PH]]],
    [['.d-win--0', [0.04, 0.1, 0.92, PH]], ['.d-win--1', [0.04, 0.1 + PH + 0.025, 0.92, PH]], ['.d-win--2', [0.04, 0.1 + 2 * (PH + 0.025), 0.92, PH]]],
  ],
  e: [[['.e-win', [0.04, 0.46, 0.92, 0.42]]], [['.e-win', FULL]], [['.e-win', FULL]]],
};

const t = (page: Page, id: string) => page.evaluate(id => Number(getComputedStyle(document.querySelector(`[data-track="${id}"] .stage`)!).getPropertyValue('--track-t')), id);
const at = (page: Page) => page.evaluate(() => window.deck!.sections[window.deck!.current].id);

/** Whether a window shows exactly the box: points 1.5 px inside each edge hit it, points 1.5 px outside do not. */
const shows = (page: Page, id: string, sel: string, [x, y, w, h]: Box) => page.evaluate(([id, sel, x, y, w, h]) => {
  const win = document.querySelector(`[data-track="${id}"] ${sel}`)!, s = win.closest('.stage')!.getBoundingClientRect();
  const L = s.left + x * s.width, T = s.top + y * s.height, R = L + w * s.width, B = T + h * s.height, mx = (L + R) / 2, my = (T + B) / 2, d = 1.5;
  const hit = ([px, py]: number[]) => document.elementsFromPoint(px, py).some(el => win.contains(el));
  const seen = ([px, py]: number[]) => px >= 0 && py >= 0 && px < innerWidth && py < innerHeight;
  return {
    inside: [[L + d, my], [R - d, my], [mx, T + d], [mx, B - d]].filter(seen).map(hit),
    outside: [[L - d, my], [R + d, my], [mx, T - d], [mx, B + d]].filter(seen).map(hit),
  };
}, [id, sel, x, y, w, h] as const);

/** Puts the page at a stop: in step mode on the stop's own section, in scrub mode that many screens into the track. */
async function stop(page: Page, id: string, n: number, mode: string) {
  if (mode === 'step') await page.evaluate(target => window.deck!.goTo(target, { instant: true }), n ? `${id}-${n}` : id);
  else {
    await page.evaluate(id => window.deck!.goTo(id, { instant: true }), id);
    await page.evaluate(n => scrollBy({ top: n * document.documentElement.clientHeight, behavior: 'instant' }), n);
  }
  await expect.poll(() => t(page, id)).toBeCloseTo(n, 2);
}

for (const mode of ['step', 'scrub']) {
  for (const draw of ['clip', 'scale']) {
    for (const [w, h, boxes] of [[1280, 800, DESK], [390, 844, PHONE]] as const) {
      test(`${mode}, ${draw}, ${w}: at every stop t is 0, 1, 2 and each window shows its box within 1.5 px`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await open(page, `duration=150&mode=${mode}&draw=${draw}`, '', '/card.html');
        for (const [id, stops] of Object.entries(boxes)) {
          for (const [n, wins] of stops.entries()) {
            await stop(page, id, n, mode);
            await page.waitForTimeout(50);
            for (const [sel, box] of wins) {
              const r = await shows(page, id, sel, box);
              expect(r.inside, `${id} stop ${n} ${sel} inside`).toEqual(r.inside.map(() => true));
              expect(r.outside, `${id} stop ${n} ${sel} outside`).toEqual(r.outside.map(() => false));
            }
          }
        }
      });
    }
  }
}

test('step: a key, a flick and ↑ each move exactly one stop; past the last stop the next track begins', async ({ page }) => {
  await open(page, 'duration=150', '', '/card.html');
  await page.evaluate(() => window.deck!.goTo('a', { instant: true }));
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => at(page)).toBe('a-1');
  await expect.poll(() => t(page, 'a')).toBeCloseTo(1, 2);
  await page.waitForFunction(() => !window.deck!.moving);
  await page.waitForTimeout(250);
  await wheel(page, FLICK);
  await page.waitForTimeout(600);
  expect(await at(page)).toBe('a-2');
  await expect.poll(() => t(page, 'a')).toBeCloseTo(2, 2);
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => at(page)).toBe('a-1');
  await page.waitForFunction(() => !window.deck!.moving);
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => at(page)).toBe('a-2');
  await page.waitForFunction(() => !window.deck!.moving);
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => at(page)).toBe('b');
  await expect.poll(() => t(page, 'b')).toBeCloseTo(0, 2);
});

test.describe('touch', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'touch events are dispatched through the Chrome DevTools Protocol');
  test.use({ hasTouch: true });
  test('step: one swipe moves one stop', async ({ page }) => {
    await open(page, 'duration=150', '', '/card.html');
    await page.evaluate(() => window.deck!.goTo('c', { instant: true }));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 600 }] });
    for (let i = 1; i <= 8; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300, y: 600 - 40 * i }] });
      await page.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => at(page)).toBe('c-1');
    await expect.poll(() => t(page, 'c')).toBeCloseTo(1, 2);
  });
});

test('scrub: each track is one tall section; the picture follows the wheel; past its end the next gesture moves on', async ({ page }) => {
  await open(page, 'duration=150&mode=scrub', '', '/card.html');
  const tracks = await page.evaluate(() => window.deck!.sections.map(s => s.id));
  expect(tracks).toEqual(['start', 'a', 'b', 'c', 'd', 'e', 'end']);
  await page.evaluate(() => window.deck!.goTo('a', { instant: true }));
  const vh = await page.evaluate(() => document.documentElement.clientHeight);
  // half a screen of wheel input, in one gesture
  await wheel(page, Array(10).fill(vh / 20), 30);
  await expect.poll(() => t(page, 'a')).toBeGreaterThan(0.45);
  expect(await t(page, 'a')).toBeLessThan(0.55);
  // on to the end of the track: it stops there
  await wheel(page, Array(30).fill(vh / 10), 30);
  await expect.poll(() => t(page, 'a')).toBeCloseTo(2, 2);
  expect(await at(page)).toBe('a');
  // a new gesture moves on to the next track
  await page.waitForTimeout(400);
  await wheel(page, FLICK);
  await expect.poll(() => at(page)).toBe('b');
});

test('the header takes the picture\'s colours over the picture and the ground\'s over the margin round the card', async ({ page }) => {
  await open(page, 'duration=150', '', '/card.html');
  const bar = () => page.evaluate(() => {
    const s = getComputedStyle(document.querySelector('.bar')!);
    return [s.getPropertyValue('--chrome-fg').trim(), s.getPropertyValue('--chrome-bg').trim()];
  });
  await page.evaluate(() => window.deck!.goTo('a', { instant: true }));
  await expect.poll(bar).toEqual(['#0a0a0a', '#ffd60a']);
  await page.keyboard.press('ArrowDown');
  await expect.poll(bar).toEqual(['#fff', '#000']);
  await page.waitForFunction(() => !window.deck!.moving);
  // E's card grows into the red screen, whose text is black
  await page.evaluate(() => window.deck!.goTo('e-1', { instant: true }));
  await expect.poll(bar).toEqual(['#0a0a0a', '#ff3b30']);
});

test('keys 1–5 jump to the tracks, s switches the mode in place, d shows t and the frame times', async ({ page }) => {
  await open(page, 'duration=150', '', '/card.html');
  await page.keyboard.press('3');
  await expect.poll(() => at(page)).toBe('c');
  await page.waitForFunction(() => !window.deck!.moving);
  await page.keyboard.press('d');
  await expect(page.locator('[data-frames]')).toContainText('C t 0.00 · clip · last second:');
  await expect(page.locator('.bar .page')).toHaveText('page to card · C beside · step');
  await page.keyboard.press('s');
  await page.waitForURL(/mode=scrub.*#c$/);
  await page.waitForFunction(() => window.deck && document.documentElement.dataset.mode === 'scrub');
  await expect.poll(() => at(page)).toBe('c');
  await expect(page.locator('.bar .page')).toHaveText('page to card · C beside · scrub');
});
