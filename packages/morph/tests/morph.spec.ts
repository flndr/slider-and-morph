import { expect, test, type Page } from '@playwright/test';

/** Opens a page of the morph demo by its plain address (Morph finds the tile a page came from by its exact address). */
const go = async (page: Page, path: string) => {
  await page.goto(path);
  await page.waitForFunction(() => !!window.morph);
};
/** Where the page is: its address, its kind (overview, gallery, work), the scroll, any transition layer left over. */
const where = (page: Page) => page.evaluate(() => ({
  path: location.pathname.split('/').slice(-2).filter((p, i) => i === 1 || p === 'work').join('/'),
  kind: document.querySelector('main')!.dataset.page,
  y: Math.round(scrollY),
  layers: document.querySelectorAll('[data-morph-layer]').length,
}));
const settled = (page: Page, kind: string) =>
  page.waitForFunction(k => !window.morph.busy && document.querySelector('main')!.dataset.page === k, kind, { timeout: 8000 });
const box = (page: Page, sel: string) => page.evaluate(sel => { const r = document.querySelector(sel)!.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
const cover = (page: Page, sel: string) => page.evaluate(sel => { const c = document.querySelector(sel)!; return [c.className, c.textContent!.trim(), [...c.querySelectorAll('svg')].map(i => i.outerHTML)]; }, sel);

test('no slider here: the morph works alone', async ({ page }) => {
  await go(page, '/grid.html');
  expect(await page.evaluate(() => 'deck' in window || !!document.querySelector('[data-slider-section]') || document.documentElement.hasAttribute('data-slider'))).toBe(false);
});

for (const [name, layout] of [['grid', 'grid'], ['strip', 'strip'], ['column', 'column']] as const) {
  test(`${name}: seven tiles, each its page's cover scaled to its box`, async ({ page }) => {
    await go(page, `/${name}.html`);
    await expect(page.locator('[data-gallery]')).toHaveAttribute('data-gallery-layout', layout);
    expect(await page.locator('[data-tile]').count()).toBe(7);
    // the cover inside each tile is exactly as big as the tile's box
    const fits = await page.evaluate(() => [...document.querySelectorAll('[data-tile]')].map(t => {
      const v = t.querySelector('[data-tile-view]')!.getBoundingClientRect(), c = t.querySelector('[data-tile-cover]')!.getBoundingClientRect();
      return Math.abs(v.width - c.width) < 1 && Math.abs(v.height - c.height) < 1 && Math.abs(v.width / v.height - innerWidth / innerHeight) < 0.02;
    }));
    expect(fits).toEqual(Array(7).fill(true));
  });
}

test('the grid has three columns, two on a phone; the strip is a column on a phone', async ({ page }) => {
  await go(page, '/grid.html');
  const xs = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-tile]')].map(t => Math.round(t.getBoundingClientRect().left)))].length);
  expect(xs).toBe(3);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-tile]')].map(t => Math.round(t.getBoundingClientRect().left)))].length)).toBe(2);
  await go(page, '/strip.html');
  await expect(page.locator('[data-gallery]')).toHaveAttribute('data-gallery-layout', 'column');
});

for (const [name, kind] of [['grid', 'lift'], ['strip', 'dive'], ['column', 'lift']] as const) {
  test(`${name} (${kind}): a click opens the tile's page at its cover; Escape and Back return onto the same tile; Forward opens it again`, async ({ page }) => {
    await go(page, `/${name}.html`);
    const tile = page.locator('[data-tile="harbor"]');
    await expect(tile).toHaveAttribute('data-morph', kind);
    await tile.scrollIntoViewIfNeeded();
    const left = await where(page), mini = await cover(page, '[data-tile="harbor"] .cover');
    await tile.locator('[data-tile-view]').click();
    await settled(page, 'work');
    expect(await where(page)).toEqual({ path: 'work/harbor.html', kind: 'work', y: 0, layers: 0 });
    expect(await page.title()).toBe('Harbor · morph');
    const vw = await page.evaluate(() => [document.documentElement.clientWidth, document.documentElement.clientHeight]);
    expect(await box(page, '[data-cover]')).toEqual({ x: 0, y: 0, w: vw[0], h: vw[1] });
    expect(await cover(page, '[data-cover]')).toEqual(mini); // the tile showed exactly this
    await page.mouse.wheel(0, 900);
    await expect.poll(async () => (await where(page)).y).toBeGreaterThan(200);
    await page.keyboard.press('Escape');
    await settled(page, 'gallery');
    expect(await where(page)).toEqual({ ...left, layers: 0 });
    // the gallery at rest again: not moved, every tile shown
    expect(await page.evaluate(() => {
      const g = document.querySelector<HTMLElement>('[data-gallery]')!;
      return [g.style.transform, [...g.querySelectorAll<HTMLElement>('[data-tile]')].every(t => t.style.opacity === '' && t.querySelector<HTMLElement>('[data-tile-view]')!.style.visibility === '')];
    })).toEqual(['', true]);
    await page.goForward();
    await settled(page, 'work');
    expect((await where(page)).path).toBe('work/harbor.html');
    await page.goBack();
    await settled(page, 'gallery');
    expect((await where(page)).path).toBe(`${name}.html`);
  });
}

test('the Porthole at the end of a page reveals the next project; Escape shrinks it back where the page was left', async ({ page }) => {
  await go(page, '/work/ledger.html');
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(150);
  const left = (await where(page)).y;
  await expect(page.locator('.porthole')).toHaveAttribute('href', /harbor\.html$/);
  await page.click('.porthole__view');
  await expect.poll(async () => (await where(page)).path).toBe('work/harbor.html');
  await settled(page, 'work');
  expect((await where(page)).y).toBe(0);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await where(page)).path).toBe('work/ledger.html');
  await settled(page, 'work');
  const back = await where(page);
  expect(Math.abs(back.y - left)).toBeLessThanOrEqual(2);
  expect(back.layers).toBe(0);
});

test('a page opened directly: Escape goes up to its up page, or to the gallery seen last, onto its tile', async ({ page }) => {
  await go(page, '/work/signal.html');
  await page.keyboard.press('Escape');
  await settled(page, 'gallery');
  expect(await where(page)).toMatchObject({ path: 'grid.html', layers: 0 });
  await expect.poll(() => page.evaluate(() => { const r = document.querySelector('[data-tile="signal"] [data-tile-view]')!.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1; })).toBe(true); // "nearest" puts it flush with the edge
  await go(page, '/strip.html');
  await go(page, '/work/atlas.html');
  await page.keyboard.press('Escape');
  await settled(page, 'gallery');
  expect(await where(page)).toMatchObject({ path: 'strip.html', layers: 0 });
});

const WORKS = ['atlas', 'ledger', 'harbor', 'field-notes', 'signal', 'orchard', 'kiln'];
test('every project page is a real page: its cover first, the project, a Porthole to the next; no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  for (const [i, slug] of WORKS.entries()) {
    await go(page, `/work/${slug}.html`);
    const r = await page.evaluate(() => ({
      first: document.querySelector('main')!.firstElementChild!.hasAttribute('data-cover'),
      covers: document.querySelectorAll('[data-cover]').length,
      porthole: document.querySelector('.porthole')!.getAttribute('href'),
      parts: document.querySelectorAll('.work__part').length,
      pictures: document.querySelectorAll('.work__pic svg[role="img"]').length,
      drawn: document.querySelectorAll('[data-cover] svg[role="img"]').length,
      bitmaps: document.querySelectorAll('main img').length,
      invented: document.querySelector('.work__invented')!.textContent,
    }));
    expect(r.first, slug).toBe(true);
    expect(r.covers, slug).toBe(1);
    expect(r.porthole, slug).toMatch(new RegExp(`${WORKS[(i + 1) % WORKS.length]}\\.html$`));
    expect(r.parts, slug).toBeGreaterThan(0);
    expect(r.pictures, slug).toBe(3);
    expect(r.drawn, slug).toBe(1);
    expect(r.bitmaps, slug).toBe(0); // every picture is drawn
    expect(r.invented, slug).toContain('invented for this demo');
  }
  for (const p of ['/index.html', '/grid.html', '/strip.html', '/column.html']) await go(page, p);
  expect(errors).toEqual([]);
});

test('the menu lists every page of this site and the slider demos, marks this one, and Escape closes it without going back', async ({ page }) => {
  await go(page, '/grid.html');
  await page.click('[data-tile="atlas"] [data-tile-view]');
  await settled(page, 'work');
  await page.click('[data-menu-toggle]');
  await expect(page.locator('#menu')).toBeVisible();
  const items = await page.locator('#menu a').evaluateAll(as => as.map(a => [a.querySelector('b')!.textContent, a.hasAttribute('aria-current')]));
  expect(items.map(i => i[0])).toEqual(['overview', 'grid', 'strip', 'column', 'a project page', 'catalogue', 'slider demos', 'page to card', 'the guide']);
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeHidden();
  expect((await where(page)).path).toBe('work/atlas.html');
  // after a swap the links still lead to the site's pages
  await page.click('[data-menu-toggle]');
  await page.click('#menu a:has-text("strip")');
  await page.waitForURL(/\/strip\.html$/);
});

test('the catalogue: every part by its name; this demo\'s pages are links here, the slider\'s lead to its site; the header leads there and back', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await go(page, '/grid.html');
  await page.click('.bar__link'); // a plain link: the catalogue has no Cover
  await page.waitForURL(/\/catalogue\.html$/);
  await expect(page.locator('[data-page-name]')).toHaveText('catalogue');
  await expect(page.locator('#menu a[aria-current] b')).toHaveText(['catalogue']);
  expect(await page.locator('main h3').count()).toBeGreaterThan(20);
  await expect(page.locator('main a:text-is("grid.html")').first()).toHaveAttribute('href', './grid.html');
  await expect(page.locator('main a:text-is("basics.html")').first()).toHaveAttribute('href', '../slider/basics.html');
  // every link in the document leads to a heading on it, a page of this site or the slider's site
  const lost = await page.evaluate(() => [...document.querySelectorAll('main a')].map(a => a.getAttribute('href')!)
    .filter(h => (h.startsWith('#') ? !document.getElementById(h.slice(1)) : !h.startsWith('./') && !h.startsWith('../slider/'))));
  expect(lost).toEqual([]);
  // a name lands below the header
  await page.locator('main a[href="#dive"]').first().click();
  await expect(page.locator('h3#dive')).toBeInViewport();
  expect((await box(page, 'h3#dive')).y).toBeGreaterThanOrEqual(64);
  // back at the gallery, a tile still opens
  await page.goBack();
  await page.goBack();
  await page.waitForURL(/\/grid\.html$/);
  await page.waitForFunction(() => !!window.morph);
  await page.click('[data-tile="atlas"] [data-tile-view]');
  await settled(page, 'work');
  expect(errors).toEqual([]);
});

test('the header takes the colours under it: black over a gallery page, the cover\'s on a project page', async ({ page }) => {
  await go(page, '/grid.html');
  const bar = () => page.evaluate(() => getComputedStyle(document.querySelector('.bar')!).getPropertyValue('--chrome-bg').trim());
  await expect.poll(bar).toBe('#000');
  await page.click('[data-tile="ledger"] [data-tile-view]');
  await settled(page, 'work');
  await expect.poll(bar).toBe('#ffd60a');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('opening and closing are instant', async ({ page }) => {
    await go(page, '/column.html');
    const t0 = Date.now();
    await page.click('[data-tile="atlas"] [data-tile-view]');
    await settled(page, 'work');
    await page.keyboard.press('Escape');
    await settled(page, 'gallery');
    expect(Date.now() - t0).toBeLessThan(2500);
  });
});

test('a swapped-in page brings the attributes of <html> it names (htmlAttributes): the gallery\'s class goes and comes back', async ({ page }) => {
  await go(page, '/grid.html');
  expect(await page.evaluate(() => document.documentElement.className)).toBe('page--grid');
  await page.click('[data-tile="atlas"] [data-tile-view]');
  await settled(page, 'work');
  expect(await page.evaluate(() => document.documentElement.className)).toBe('');
  await page.keyboard.press('Escape');
  await settled(page, 'gallery');
  expect(await page.evaluate(() => document.documentElement.className)).toBe('page--grid');
});
