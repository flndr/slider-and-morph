import { expect, test } from '@playwright/test';
import { arrive, open } from './helpers';

// "tested" means a browser visited and nothing threw: walk everything the demo has and collect every error
test('walking every section, slide, link, setting and the debug overlay throws nothing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await open(page);
  await page.keyboard.press('d');
  await page.mouse.wheel(0, 100); await arrive(page, 1);
  for (let i = 1; i <= 4; i++) { await page.keyboard.press('ArrowRight'); await arrive(page, 1, { slide: i }); }
  await page.keyboard.press('ArrowDown'); await arrive(page, 2);
  for (let i = 0; i < 6; i++) await page.keyboard.press('PageDown');
  await page.waitForFunction(() => !window.deck!.moving); // keys during a move are dropped (K1)
  await page.waitForTimeout(300);
  await page.keyboard.press('End'); await arrive(page, 6);
  await page.keyboard.press('ArrowUp'); await arrive(page, 5);
  await page.click('.linklist a[href="#long-end"]');
  await page.waitForFunction(() => window.deck!.current === 2 && !window.deck!.moving);
  await page.click('[data-panel-toggle]');
  await page.selectOption('select[name=easing]', 'linear');
  await page.selectOption('select[name=when]', 'not all');
  await page.selectOption('select[name=when]', 'all');
  await page.selectOption('select[name=motion]', 'reduce');
  await page.click('[data-lifecycle]'); // destroy
  await page.click('[data-lifecycle]'); // create again
  await page.keyboard.press('Escape');
  await page.keyboard.press('Home'); await arrive(page, 0);
  await page.keyboard.press('d');
  expect(errors).toEqual([]);
});
