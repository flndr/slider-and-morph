import { expect, test } from '@playwright/test';
import { arrive, FLICK, open, wheel } from './helpers';

const PAGES = ['index', 'basics', 'colors', 'progress', 'stack', 'depth', 'blend', 'feel', 'drag', 'compare', 'projects', 'indicators', 'card', 'catalogue'];

for (const name of PAGES) {
  test(`${name}.html walks without an error`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await open(page, 'duration=150', '', `/${name}.html`);
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'End', 'ArrowDown', 'Home', 'ArrowUp']) {
      await page.keyboard.press(key);
      await page.waitForTimeout(220);
    }
    await page.keyboard.press('d');
    await page.click('[data-demos-toggle]');
    await expect(page.locator('#demos')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });
}

test('the demos menu lists every page and marks this one', async ({ page }) => {
  await open(page, 'duration=150', '', '/depth.html');
  // this site's pages, in order; then the morph's site under "elsewhere"
  const links = await page.locator('#demos a[href^="./"]').evaluateAll(as => as.map(a => [a.getAttribute('href'), a.getAttribute('aria-current')]));
  expect(links.map(l => l[0])).toEqual(PAGES.map(p => `./${p}.html`));
  expect(links.filter(l => l[1] === 'page')).toEqual([['./depth.html', 'page']]);
});

test('overview: Enter opens the demo on screen', async ({ page }) => {
  await open(page, 'duration=150', '', '/index.html');
  await page.keyboard.press('ArrowDown');
  await arrive(page, 1);
  await page.keyboard.press('Enter');
  await page.waitForURL(/basics\.html/);
});

test('compare: one flick over the left panel moves the right panel exactly one screen (H)', async ({ page }) => {
  await page.goto('/compare.html');
  const right = page.frameLocator('[data-panel="slider"]');
  await page.waitForFunction(() => {
    const w = document.querySelector<HTMLIFrameElement>('[data-panel="slider"]')!.contentWindow as Window & { deck?: unknown };
    return !!w?.deck;
  });
  await page.waitForTimeout(800); // the mirroring is wired once both panels have loaded
  const box = (await page.locator('[data-panel="snap"]').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await wheel(page, FLICK);
  await page.waitForTimeout(1600);
  expect(await page.evaluate(() => (document.querySelector<HTMLIFrameElement>('[data-panel="slider"]')!.contentWindow as Window & { deck: { current: number } }).deck.current)).toBe(1);
  await expect(page.locator('[data-counts="slider"] li').first()).toHaveText('gesture 1: 1 screen');
  await expect(right.locator('[data-mode]').first()).toHaveText('slider');
});

test('projects: the seven invented projects in their order, their pictures as slides (I)', async ({ page }) => {
  await open(page, 'duration=150', '', '/projects.html');
  expect(await page.evaluate(() => window.deck!.sections.map(s => s.id))).toEqual(['projects', 'atlas', 'ledger', 'harbor', 'field-notes', 'signal', 'orchard', 'kiln']);
  const titles = await page.locator('main .title').allTextContents();
  expect(titles.slice(1)).toEqual([
    'The bike routes of a city, on one map',
    'Bookkeeping for a shop with one till',
    'A booking board for a small ferry line',
    'A notebook that knows where it was opened',
    'Status pages that say what is wrong',
    'A harvest planned row by row',
    'A pottery studio’s shop, one firing at a time',
  ]);
  for (const id of ['atlas', 'kiln']) expect(await page.locator(`#${id} [data-slider-slides] > *`).count()).toBe(4);
  // a move to a slide of another screen lands on it, and its picture is there: drawn, inside the slide, above the pager
  for (const [k, sel] of [[1, '.drawing'], [2, '.drawing'], [3, '.flow']] as const) {
    await page.evaluate(k => window.deck!.goTo(`harbor-${k}`, { instant: true }), k);
    await expect.poll(() => page.evaluate(() => window.deck!.slide())).toBe(k);
    const r = await page.evaluate(([k, sel]) => {
      const b = document.querySelector(`#harbor-${k} ${sel}`)!.getBoundingClientRect(), bar = document.querySelector('.bar')!.getBoundingClientRect(), pager = document.querySelector('#harbor .pager')!.getBoundingClientRect();
      return { big: b.width > 300 && b.height > 200, inside: b.left >= 0 && b.right <= innerWidth && b.top >= bar.bottom && b.bottom <= pager.top };
    }, [k, sel] as const);
    expect(r, `slide ${k}`).toEqual({ big: true, inside: true });
  }
  // how it works: the lines are drawn once the slide has been seen, not before
  const drawn = (id: string) => page.evaluate(id => [...document.querySelectorAll(`#${id} .flow polyline:not(.dashed)`)].every(l => parseFloat(getComputedStyle(l).strokeDashoffset) === 0), id);
  await expect.poll(() => drawn('harbor-3'), { timeout: 5000 }).toBe(true);
  expect(await drawn('kiln-3')).toBe(false);
});

test('colour blend: the header switches halfway through a move, going down and going up alike (D)', async ({ page }) => {
  await open(page, 'duration=2000', '', '/blend.html');
  await page.evaluate(() => window.deck!.set({ easing: 'linear' }));
  const fg = () => page.evaluate(() => document.querySelector<HTMLElement>('.bar')!.style.getPropertyValue('--chrome-fg'));
  // violet (white text) down to orange (black text)
  expect(await fg()).toBe('#fff');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(600); // 30 %
  expect(await fg()).toBe('#fff');
  await page.waitForTimeout(800); // 70 %
  expect(await fg()).toBe('#0a0a0a');
  await arrive(page, 1);
  // and back up: the same halfway point
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(600); // 30 %
  expect(await fg()).toBe('#0a0a0a');
  await page.waitForTimeout(800); // 70 %
  expect(await fg()).toBe('#fff');
  await arrive(page, 0);
});

test('colour blend: the blend is the page\'s background, which Safari tints its bars from; nothing fixed at the edges (D)', async ({ page }) => {
  await open(page, 'duration=2000', '', '/blend.html');
  await page.evaluate(() => window.deck!.set({ easing: 'linear' }));
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/\d+/g)!.map(Number));
  const [violet, orange] = await page.evaluate(() => ['violet', 'orange'].map(id => {
    const h = getComputedStyle(document.getElementById(id)!).getPropertyValue('--bg').trim().slice(1);
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  }));
  expect(await bg()).toEqual(violet);
  // no fixed element with a colour of its own: Safari would take its colour instead and keep it
  expect(await page.evaluate(() => [...document.querySelectorAll('main *')].filter(el => {
    for (const pseudo of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pseudo);
      if (cs.position === 'fixed' && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') return true;
    }
    return false;
  }).length)).toBe(0);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(1000); // about halfway: between the two, channel by channel
  expect(await page.evaluate(() => window.deck!.moving)).toBe(true);
  const mid = await bg();
  mid.forEach((v, k) => {
    expect(v).toBeGreaterThan(Math.min(violet[k], orange[k]));
    expect(v).toBeLessThan(Math.max(violet[k], orange[k]));
  });
  await arrive(page, 1);
  await expect.poll(bg).toEqual(orange); // painted in the frame after the last progress values
});

const KEPT = ['a', 'b', 'e', 'g', 'h'];

test('indicators: each marks the current screen, shows the names on hover, and goes where it is clicked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const v of KEPT) {
    await open(page, `duration=150&v=${v}`, '', '/indicators.html');
    const nav = page.locator(`.ind-${v}`);
    await expect(nav, v).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await arrive(page, 1);
    await expect(nav.locator('li[data-i="1"] > a'), v).toHaveAttribute('aria-current', 'true');
    const box = (await nav.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const name = nav.locator('li[data-i="3"] .name');
    await expect.poll(() => name.evaluate(el => parseFloat(getComputedStyle(el).opacity)), { message: v }).toBeGreaterThan(0.5);
    await name.locator('xpath=..').click();
    await arrive(page, 3);
  }
  expect(errors).toEqual([]);
});

test('indicators: no solid backgrounds; while the names show, the whole side they sit on is blurred, easing in', async ({ page }) => {
  for (const v of KEPT) {
    await open(page, `duration=150&v=${v}`, '', '/indicators.html');
    const nav = page.locator(`.ind-${v}`), side = v === 'h' ? 'bottom' : 'right';
    const fills = await nav.evaluate(n => [...n.querySelectorAll('.name, li > a, .label, .next')].map(e => getComputedStyle(e).backgroundColor));
    expect(new Set(fills), v).toEqual(new Set(['rgba(0, 0, 0, 0)']));
    const band = () => page.evaluate(side => {
      const b = document.querySelector(`.backdrop--${side}`)!, r = b.getBoundingClientRect();
      return { blur: getComputedStyle(b, '::before').backdropFilter, veil: getComputedStyle(b, '::after').opacity,
        edge: side === 'right' ? r.right === innerWidth && r.top === 0 && r.bottom === innerHeight : r.bottom === innerHeight && r.left === 0 && r.right === innerWidth };
    }, side);
    await page.mouse.move(300, 300); // at rest: no blur at all
    await expect.poll(async () => (await band()).blur, { message: v }).toBe('none');
    const box = (await nav.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(async () => (await band()).blur, { message: v }).toBe('blur(12px)');
    expect(await band(), v).toMatchObject({ veil: '0', edge: true });
  }
  // the blur eases in: its radius passes through values between 0 and 12 px, it does not appear at once
  await open(page, 'duration=150&v=a', '', '/indicators.html');
  await page.mouse.move(300, 300);
  const box = (await page.locator('.ind-a').boundingBox())!;
  const samples: number[] = [];
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 12; i++) {
    const f = await page.evaluate(() => getComputedStyle(document.querySelector('.backdrop--right')!, '::before').backdropFilter);
    const m = /blur\(([\d.]+)px\)/.exec(f);
    samples.push(m ? parseFloat(m[1]) : 0);
    await page.waitForTimeout(30);
  }
  expect(samples.some(r => r > 0 && r < 12), samples.join(' ')).toBe(true);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.backdrop--right')!, '::before').backdropFilter)).toBe('blur(12px)');
  // blur + veil: the screen's own colour at 80 %, its strength in the mask
  await open(page, 'duration=150&v=a&behind=veil', '', '/indicators.html');
  await page.evaluate(() => window.deck!.goTo('approach', { instant: true }));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.backdrop--right')!, '::after').opacity)).toBe('1');
  expect(await page.evaluate(() => {
    const b = getComputedStyle(document.querySelector('.backdrop--right')!, '::after');
    return [b.backgroundColor, /0\.8\)/.test(b.maskImage)];
  })).toEqual(['rgb(242, 242, 242)', true]); // the paper of the approach screen; 80 % in the mask
});

test('indicators: under the open band a plain screen keeps its exact colour, and with the veil something shines through', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'headless Firefox draws no backdrop blur; the check is about how Chromium composites it');
  const read = (png: Buffer) => page.evaluate(async b64 => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d')!; x.drawImage(img, 0, 0);
    return Array.from(x.getImageData(0, 0, img.width, img.height).data);
  }, png.toString('base64'));
  // the drift this guards against: a translucent veil (or one on the blur's own layer) moved the plain colour by one step,
  // and the fading edge drew that as faint bands. Checked on the first project slide (lime, plain on the right and below)
  for (const behind of ['blur', 'veil']) for (const v of ['a', 'h']) {
    await open(page, `duration=0&v=${v}&behind=${behind}`, '', '/indicators.html');
    await page.evaluate(() => window.deck!.goTo('projects', { instant: true }));
    const box = (await page.locator(`.ind-${v}`).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
    await page.waitForTimeout(600);
    const b = await page.evaluate(v => document.querySelector(`.backdrop--${v === 'h' ? 'bottom' : 'right'}`)!.getBoundingClientRect().toJSON(), v);
    // a patch in the band's fading edge and into its middle, clear of the names and of the slide's own text
    const clip = v === 'h' ? { x: b.width * 0.5, y: b.top + 4, width: 300, height: b.height - 40 } : { x: b.left + 4, y: 100, width: 140, height: 120 };
    const d = await read(await page.screenshot({ clip }));
    let off = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] !== 215 || d[i + 1] !== 245 || d[i + 2] !== 42) off++;
    expect(off, `${v} ${behind}`).toBe(0);
  }
  // shine-through: over the big word on the approach screen, the veil leaves the letters faintly visible
  await open(page, 'duration=0&v=a&behind=veil', '', '/indicators.html');
  await page.evaluate(() => window.deck!.goTo('approach', { instant: true }));
  const box = (await page.locator('.ind-a').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.5);
  await page.waitForTimeout(600);
  const word = await page.evaluate(() => document.querySelector('.huge')!.getBoundingClientRect().toJSON());
  const band = await page.evaluate(() => document.querySelector('.backdrop--right')!.getBoundingClientRect().toJSON());
  // in the band's full-strength part, over the letters that run under it, left of the names
  const d = await read(await page.screenshot({ clip: { x: band.left + band.width * 0.36, y: word.top + 20, width: band.width * 0.2, height: word.height - 40 } }));
  let darkest = 255;
  for (let i = 0; i < d.length; i += 4) darkest = Math.min(darkest, d[i]);
  expect(darkest).toBeLessThan(225); // something of the letters shows (plain paper is 242)
  expect(darkest).toBeGreaterThan(120); // but faintly, not the black letters themselves
});

test('indicators: a hitbox opens the menu off the markers, the way to a name keeps it open, it closes a moment after leaving', async ({ page }) => {
  for (const v of KEPT) {
    await open(page, `duration=150&v=${v}`, '', '/indicators.html');
    const nav = page.locator(`.ind-${v}`), box = (await nav.boundingBox())!;
    const name = nav.locator('li[data-i="5"] .name'); // Wall
    const shown = () => name.evaluate(el => getComputedStyle(el).visibility === 'visible' && parseFloat(getComputedStyle(el).opacity) > 0.5);
    // off the markers but inside the hitbox: 20 px to the left of the indicator (above it, for the one at the bottom)
    const [hx, hy] = v === 'h' ? [box.x + box.width / 2, box.y - 18] : [box.x - 20, box.y + box.height / 2];
    await page.mouse.move(300, 300);
    await page.mouse.move(hx, hy);
    await expect.poll(shown, { message: `${v} hitbox` }).toBe(true);
    // from there to the name, step by step across any gap: the menu stays open, and the name takes the click
    const nb = (await name.boundingBox())!;
    await page.mouse.move(nb.x + nb.width / 2, nb.y + nb.height / 2, { steps: 12 });
    expect(await shown(), `${v} on the way`).toBe(true);
    await page.mouse.click(nb.x + nb.width / 2, nb.y + nb.height / 2);
    await arrive(page, 5);
    // leaving: still there a moment later, gone after the delay (a click does not hold it open)
    await page.mouse.move(300, 300);
    await page.waitForTimeout(80);
    expect(await name.evaluate(el => getComputedStyle(el).visibility), `${v} grace`).toBe('visible');
    await expect.poll(() => name.evaluate(el => getComputedStyle(el).visibility), { message: `${v} closed` }).toBe('hidden');
  }
});

test('indicators: keyboard focus opens the menu too', async ({ page }) => {
  await open(page, 'duration=150&v=a', '', '/indicators.html');
  await page.locator('.ind-a li[data-i="2"] > a').focus();
  await page.keyboard.press('Tab'); // a keyboard move makes the focus visible
  await expect.poll(() => page.locator('.ind-a li[data-i="3"] .name').evaluate(el => getComputedStyle(el).visibility)).toBe('visible');
});

test('indicators: each takes the colours of the screen under its own middle, as a whole (Tom: option a)', async ({ page }) => {
  await open(page, 'duration=150&settle=0&v=a', '', '/indicators.html');
  const fg = (sel: string) => page.evaluate(sel => document.querySelector<HTMLElement>(sel)!.style.getPropertyValue('--chrome-fg'), sel);
  const at = async (f: number) => {
    // indicators.ts fires a resize as it starts; the library realigns 100 ms later, and a scroll made in between, before its
    // scroll event, would be undone (it failed here three times in full runs): wait that out first
    await page.waitForTimeout(250);
    await page.evaluate(f => scrollTo({ top: innerHeight * f, behavior: 'instant' }), f);
    await page.waitForTimeout(150);
  };
  // the projects screen (lime: black text) 40 % from the top: under the rail's middle, not yet under the header
  await at(0.6);
  await expect.poll(() => fg('.ind-a')).toBe('#0a0a0a');
  expect(await fg('.bar')).toBe('#fff');
  // 60 % from the top: the rail is still over hello (ink: white text)
  await at(0.4);
  await expect.poll(() => fg('.ind-a')).toBe('#fff');
  // the next hint sits at the bottom: there the projects screen is already under it
  await open(page, 'duration=150&settle=0&v=h', '', '/indicators.html');
  await at(0.4);
  await expect.poll(() => fg('.ind-h')).toBe('#0a0a0a');
});

test('bottom edge: bands from the bottom edge up, in the page and fixed, start at the same edge; the page does not scroll', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/safe.html');
  await expect(page.locator('[data-values] dd')).toHaveCount(6);
  for (const which of ['page', 'fixed']) {
    const bands = page.locator(`[data-bands="${which}"] li`);
    await expect(bands).toHaveCount(16);
    const first = await bands.first().boundingBox(), last = await bands.last().boundingBox();
    expect(first!.y + first!.height).toBe(664); // A and 1 end at the bottom edge
    expect(last!.y).toBe(664 - 16 * 20);
  }
  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(errors).toEqual([]);
});

test('viewport: measures every height, and on a desktop they are all the same', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/viewport.html');
  const values = await page.locator('[data-values] dd').allTextContents();
  expect(values).toHaveLength(12);
  const vh = String(page.viewportSize()!.height);
  // innerHeight, html.clientHeight, 100svh, 100dvh, 100lvh, 100vh, fixed: one number on a screen without a toolbar
  for (const i of [0, 2, 3, 4, 5, 6, 7]) expect(values[i]).toBe(vh);
  expect(values[11]).toBe('shown');
  await page.mouse.wheel(0, 400);
  await expect(page.locator('[data-values] dd').nth(10)).not.toHaveText('0');
  expect(errors).toEqual([]);
});

test('bars: every variant loads, and "next colour" changes the page and the header together', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const v of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
    await page.goto(`/bars.html?v=${v}`);
    await expect(page.locator('html')).toHaveAttribute('data-v', v);
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const before = await bg();
    await page.click('[data-next]');
    expect(await bg()).not.toBe(before);
    if (v === 'b') await expect(page.locator('.bar .btn')).toHaveCSS('pointer-events', 'auto');
  }
  expect(errors).toEqual([]);
});

test('Safari\'s strips: the header carries the colour under it, painted only under its text; the page takes the bottom screen\'s', async ({ page }) => {
  await open(page, 'duration=150', '', '/colors.html');
  const look = () => page.evaluate(() => {
    const bar = getComputedStyle(document.querySelector('.bar')!), rgb = (c: string) => c.match(/[\d.]+/g)!.slice(0, 3).join(',');
    const bg = (el: Element) => { const h = getComputedStyle(el).getPropertyValue('--bg').trim().slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(','); };
    const top = document.elementsFromPoint(innerWidth / 2, 32).find(e => e.closest('[data-slider-section]') && getComputedStyle(e).getPropertyValue('--bg'))!;
    const bottom = document.elementsFromPoint(innerWidth / 2, innerHeight - 2).find(e => e.closest('[data-slider-section]') && getComputedStyle(e).getPropertyValue('--bg'))!;
    const edge = document.querySelector('[data-edge]')!, es = getComputedStyle(edge), er = edge.getBoundingClientRect();
    return {
      header: rgb(bar.backgroundColor), clip: bar.backgroundClip, ground: rgb(getComputedStyle(document.body).backgroundColor), top: bg(top), bottom: bg(bottom),
      // the bottom edge strip: at the edge, full width, carrying the bottom screen's colour, painted only under text it has none of
      edge: rgb(es.backgroundColor), edgeClip: es.backgroundClip, edgeAt: Math.round(er.bottom) === innerHeight && er.width === innerWidth && !edge.textContent,
      // and paints that colour over the last 4 px and beyond the edge, where Safari shows a sliver of what lies below
      cover: (() => { const a = getComputedStyle(edge, '::after'); return rgb(a.backgroundColor) === rgb(es.backgroundColor) && a.top === '12px' && a.height === '16px'; })(),
    };
  });
  for (const key of ['', 'ArrowDown', 'ArrowDown']) {
    if (key) { await page.keyboard.press(key); await page.waitForFunction(() => !window.deck!.moving); }
    await expect.poll(async () => { const l = await look(); return [l.header === l.top, l.ground === l.bottom, l.clip, l.edge === l.bottom, l.edgeClip, l.edgeAt, l.cover]; })
      .toEqual([true, true, 'text', true, 'text', true, true]);
  }
});

test('colour blend: the header carries the blend too, for Safari\'s strip behind the clock (D)', async ({ page }) => {
  await open(page, 'duration=2000', '', '/blend.html');
  await page.evaluate(() => window.deck!.set({ easing: 'linear' }));
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(1000);
  const [body, bar, edge] = await page.evaluate(() => [document.body, document.querySelector('.bar')!, document.querySelector('[data-edge]')!].map(el => getComputedStyle(el).backgroundColor));
  expect(bar).toBe(body);
  expect(edge).toBe(body);
  await arrive(page, 1);
});

test('Safari\'s strips: the topmost fixed element at the top edge is the header, at the bottom edge the colour strip', async ({ page }) => {
  // Safari takes the topmost fixed element at an edge, whether it takes the pointer or not (Tom's iPhone, bars.html B)
  for (const path of ['/colors.html', '/blend.html', '/drag.html', '/indicators.html?v=h', '/indicators.html?v=a', '/card.html']) {
    const [p, q] = path.split('?');
    await open(page, q ?? 'duration=150', '', p);
    const topmost = await page.evaluate(() => {
      const fixed = [...document.body.children].filter(el => getComputedStyle(el).position === 'fixed');
      const at = (x: number, y: number) => fixed
        .filter(el => { const r = el.getBoundingClientRect(); return x >= r.left && x < r.right && y >= r.top && y < r.bottom; })
        .map(el => ({ el, z: Number(getComputedStyle(el).zIndex) || 0, i: fixed.indexOf(el) }))
        .sort((a, b) => b.z - a.z || b.i - a.i)[0]?.el;
      const name = (el?: Element) => (el ? `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}` : 'none');
      const xs = [0.05, 0.5, 0.95].map(f => innerWidth * f);
      return { top: xs.map(x => name(at(x, 2))), bottom: xs.map(x => name(at(x, innerHeight - 3))) };
    });
    expect(topmost.top, path).toEqual(['header.bar', 'header.bar', 'header.bar']);
    expect(topmost.bottom, path).toEqual(['div.edge', 'div.edge', 'div.edge']);
  }
});
