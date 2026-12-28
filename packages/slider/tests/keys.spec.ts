import { expect, test } from '@playwright/test';
import { arrive, jump, open, place, prevented, state } from './helpers';

test('the vertical key map (F5)', async ({ page }) => {
  await open(page);
  await page.keyboard.press('ArrowDown'); await arrive(page, 1);
  await page.keyboard.press('PageDown'); await arrive(page, 2);
  await page.keyboard.press('End'); await arrive(page, 6);
  await page.keyboard.press('PageUp'); await arrive(page, 5);
  await page.keyboard.press('ArrowUp'); await arrive(page, 4);
  await page.keyboard.press('Shift+Space'); await arrive(page, 3);
  await page.keyboard.press('Space'); await arrive(page, 4);
  await page.keyboard.press('Home'); await arrive(page, 0);
});

test('up into a tall section lands at its bottom', async ({ page }) => {
  await open(page);
  await jump(page, 'fields');
  await page.keyboard.press('ArrowUp');
  await arrive(page, 2, { at: 'end' });
});

test('a named jump up into a tall section lands at its top: a link, the address, the API; Home and End are the page\'s ends', async ({ page }) => {
  await open(page);
  await jump(page, 'fields');
  await page.evaluate(() => window.deck!.goTo('long'));
  await arrive(page, 2, { at: 'start' });
  await jump(page, 'fields');
  await page.evaluate(() => { location.hash = '#long'; });
  await arrive(page, 2, { at: 'start' });
  await jump(page, 'end');
  await page.keyboard.press('Home');
  await arrive(page, 0);
  expect((await state(page)).y).toBe(0);
  await page.keyboard.press('End');
  await page.waitForFunction(() => !window.deck!.moving && window.deck!.current === window.deck!.sections.length - 1);
  expect(await page.evaluate(() => Math.abs(scrollY - (document.documentElement.scrollHeight - document.documentElement.clientHeight)))).toBeLessThanOrEqual(1);
});

test('text areas, selects and ranges keep every key; a text field keeps its caret keys but not paging (K3)', async ({ page }) => {
  await open(page);
  await jump(page, 'fields');
  for (const sel of ['textarea', 'select', 'input[type=range]', 'input[name=text]']) {
    await page.focus(sel);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(350);
    expect((await state(page)).current, sel).toBe(3);
  }
  for (const sel of ['textarea', 'select', 'input[type=range]']) {
    await page.focus(sel);
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(350);
    expect((await state(page)).current, sel).toBe(3);
  }
  await page.focus('.form button');
  await page.keyboard.press('Space');
  await page.waitForTimeout(350);
  expect((await state(page)).current).toBe(3);
  await page.focus('input[name=text]');
  await page.keyboard.press('PageDown');
  await arrive(page, 4);
});

test('keys with Alt, Ctrl or Meta are the browser\'s (K2)', async ({ page }) => {
  await open(page);
  expect(await prevented(page, { key: 'ArrowLeft', altKey: true })).toBe(false);
  expect(await prevented(page, { key: 'ArrowDown', altKey: true })).toBe(false);
  expect(await prevented(page, { key: 'Home', ctrlKey: true })).toBe(false);
  expect(await prevented(page, { key: 'ArrowDown', metaKey: true })).toBe(false);
  expect(await prevented(page, { key: 'ArrowDown' })).toBe(true);
});

test('← → in a section without slides are left alone', async ({ page }) => {
  await open(page);
  expect(await prevented(page, { key: 'ArrowRight' })).toBe(false);
  expect(await prevented(page, { key: 'ArrowLeft' })).toBe(false);
});

test('holding ↓ walks one screen at a time and stops on release (K1)', async ({ page }) => {
  await open(page);
  await jump(page, 'fields');
  for (let i = 0; i < 24; i++) { await page.keyboard.down('ArrowDown'); await page.waitForTimeout(33); } // later downs repeat
  await page.keyboard.up('ArrowDown');
  const at = (await state(page)).current;
  expect(at).toBeGreaterThanOrEqual(5);
  await page.waitForTimeout(600);
  const s = await state(page);
  expect(s.current).toBe(at);
  expect(s.moving).toBe(false);
});

test('holding ↓ stops at the end of a tall section; a new press moves on (K5)', async ({ page }) => {
  await open(page);
  await jump(page, 'long');
  for (let i = 0; i < 60; i++) { await page.keyboard.down('ArrowDown'); await page.waitForTimeout(33); }
  await page.keyboard.up('ArrowDown');
  await page.waitForTimeout(500);
  const s = await state(page), p = await place(page, 'long');
  expect(s.current).toBe(2);
  expect(Math.abs(s.y - p.end)).toBeLessThanOrEqual(1);
  await page.keyboard.press('ArrowDown');
  await arrive(page, 3);
});

test('focus follows a move when it was inside the section left (K6)', async ({ page }) => {
  await open(page);
  await page.focus('#hello .hint');
  await page.keyboard.press('ArrowDown');
  await arrive(page, 1);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('slides');
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press('ArrowDown');
  await arrive(page, 2);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('a focused code block takes ↓ until its end, then the page moves (K4)', async ({ page }) => {
  await open(page);
  await jump(page, 'fields');
  await page.focus('[data-code]');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(300);
  expect(await page.locator('[data-code]').evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  expect((await state(page)).current).toBe(3);
  await page.locator('[data-code]').evaluate(el => { el.scrollTop = el.scrollHeight; });
  await page.keyboard.press('ArrowDown');
  await arrive(page, 4);
});
