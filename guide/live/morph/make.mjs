// Writes the pages of this folder, so that a Cover is the same markup on its page, in its Tile and in a Porthole.
//   node guide/live/morph/make.mjs        (change a page here, not in the .html; setup.js and site.css are written by hand)
import { writeFile } from 'node:fs/promises';

const pages = [['Notes', 'violet'], ['Maps', 'blue'], ['Shop', 'red'], ['Team', 'teal'], ['Blog', 'pink'], ['News', 'yellow'], ['Work', 'green']]
  .map(([word, colour]) => ({ word, colour, file: `${word.toLowerCase()}.html` }));

const cover = (p, attr = '') => `<span${attr} class="screen c-${p.colour}"><span class="big">${p.word}</span></span>`;

const tile = (p, kind, first) => `
    <a data-tile="${p.word.toLowerCase()}" data-morph="${kind}" href="${p.file}">${first ? `
      <!-- the box, in the screen's proportions; in it the page's Cover at full size, which the Gallery scales down -->` : ''}
      <span data-tile-view aria-hidden="true"><span data-tile-cover>
        ${cover(p)}
      </span></span>
      ${p.word}
    </a>`;
const tiles = (n, kind) => pages.slice(0, n).map((p, i) => tile(p, kind, !i)).join('');

const porthole = (p, label) => `<a class="next" data-morph="reveal" href="${p.file}">
      ${label}
      <!-- a clipped box; the Cover of ${p.file} in it is fixed to the screen (site.css) -->
      <span data-porthole aria-hidden="true">
        ${cover(p)}
      </span>
    </a>`;

const html = ({ title, head = '', main, cls = '', before = '', after = '' }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=JetBrains+Mono&display=swap">
<link rel="stylesheet" href="../live.css">
<link rel="stylesheet" href="../lib/gallery.css">
<link rel="stylesheet" href="site.css">
${head}</head>
<body>
${before}
<!-- the part Morph swaps; what is outside it stays -->
<main${cls ? ` class="${cls}"` : ''}>
${main}
</main>

<script src="../lib/morph.js"></script>
<script src="setup.js"></script>
${after}</body>
</html>
`;
const hint = (text) => `
  <p class="hint">${text}</p>`;
const out = {};

// ---- the seven pages ----
pages.forEach((p, i) => {
  out[p.file] = html({
    title: p.word,
    head: '<link rel="up" href="grid.html"> <!-- where Escape goes when this page was opened by its address -->\n',
    main: `  <!-- the Cover: one full screen, the same markup as in this page's Tile and Porthole -->
  ${cover(p, ' data-cover')}

  <article class="text">
    <h1 class="title">${p.word}</h1>
    <p>This is ${p.file}, a page with its own address. The ${p.colour} screen above is its Cover. Whatever opened the page showed that same screen, small or through a window, so the transition could end on it.</p>
    <p>Go back from down here, and the Cover fades in over the text first. Then it returns to where it came from.</p>
    ${porthole(pages[(i + 1) % pages.length], `Next: ${pages[(i + 1) % pages.length].word}`)}
  </article>
${hint('Escape or Back closes this page. Scroll down to read it.')}`,
  });
});

// ---- Morph ----
out['morph.html'] = html({
  title: 'Morph · minimal demo',
  head: `<style>
  /* over the layer that carries a Cover during a transition (z-index 9) */
  .bar { position: fixed; inset: 0 0 auto; z-index: 20; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 24px; padding: 10px 14px; background: #000; border-bottom: 1px solid rgb(255 255 255 / .4); }
</style>
`,
  before: `
<!-- outside main: never swapped, never reloaded -->
<header class="bar mono">
  <span>document loaded <span id="age">0</span> s ago</span>
  <span id="address"></span>
</header>
`,
  cls: 'tiles tiles--middle',
  main: `  <nav class="links">
${pages.slice(0, 3).map((p) => `    <a data-morph href="${p.file}">${p.word}</a>`).join('\n')}
  </nav>
${hint('Click or tap a word: its page opens, and the seconds above keep counting. Escape or Back returns.')}`,
  after: `<script>
  // both would start again if the document were loaded again
  const age = document.getElementById('age'), address = document.getElementById('address');
  setInterval(() => { age.textContent = Math.floor(performance.now() / 1000); }, 200);

  const show = () => { address.textContent = location.pathname.split('/').pop(); };
  show();
  document.addEventListener('morph:swap', show);
</script>
`,
});

// ---- Cover and Tile ----
out['cover.html'] = html({
  title: 'Cover and Tile · minimal demo',
  cls: 'tiles tiles--middle',
  main: `  <div data-gallery="grid" style="--gallery-columns: 3">${tiles(3, 'lift')}
  </div>
${hint('Click or tap a tile: it grows to scale 1. Escape or Back returns.')}`,
  after: `
<p class="readout"></p>
<script>
  // what the Gallery wrote on the tile's box, and what stands in it
  const show = () => {
    const view = document.querySelector('[data-tile-view]');
    const scale = view ? Number(view.style.getPropertyValue('--tile-scale')) : 1;
    const cover = document.querySelector('[data-tile-cover], [data-cover]');
    document.querySelector('.readout').textContent =
      \`Cover \${cover.offsetWidth} × \${cover.offsetHeight} px\\n\` +
      (view ? \`Tile  \${view.offsetWidth} × \${view.offsetHeight} px\\n--tile-scale \${scale.toFixed(3)}\` : 'on its own page, scale 1');
  };
  show();
  addEventListener('resize', show);
  document.addEventListener('morph:swap', show);
</script>
`,
});

// ---- Porthole ----
out['porthole.html'] = html({
  title: 'Porthole · minimal demo',
  main: `  <article class="text">
    <h1 class="title">A page with a window in it</h1>
    <p>Scroll on. Further down there is a box in this text, and in the box stands the first screen of another page.</p>
    <p>The box belongs to the text and moves with it. The picture belongs to the screen and stands still. So the box passes over it, and shows a different part of it at every position.</p>
    ${porthole(pages[0], 'A Porthole to Notes')}
    <p>Scroll back and forth and watch the word: only the edges of the box move across it.</p>
    <p>A click opens the box to the whole screen. The word is already where it will be on its page.</p>
    <p>Closed again, the page is at the position you left it at.</p>
    <p style="margin-bottom: 60vh">This text goes on for a while so that the box can leave the screen at the top.</p>
  </article>
${hint('Scroll: the box moves, the picture stands still. Click or tap it to open.')}`,
});

// ---- Reveal ----
out['reveal.html'] = html({
  title: 'Reveal · minimal demo',
  cls: 'text',
  main: `    ${porthole(pages[0], 'Next: Notes')}
${hint('Click or tap the window: its edges move out to the screen. Escape or Back closes it.')}`,
});

// ---- the three layouts ----
out['grid.html'] = html({
  title: 'Grid · minimal demo',
  cls: 'tiles',
  main: `  <h1 class="title">Grid</h1>
  <div data-gallery="grid" style="--gallery-columns: 3">${tiles(7, 'lift')}
  </div>
${hint('Scroll through the rows. Click or tap a tile to open it.')}`,
});
out['strip.html'] = html({
  title: 'Strip · minimal demo',
  cls: 'tiles tiles--middle',
  main: `  <h1 class="title">Strip</h1>
  <!-- under 760 px the same tiles are a Column -->
  <div data-gallery="strip" data-gallery-narrow="column" style="--gallery-tile: 38vw; scroll-padding-inline: var(--pad)">${tiles(7, 'dive')}
  </div>
${hint('Shift + wheel, trackpad or swipe moves the row; in a narrow window it is a column. Click or tap a tile.')}`,
});
out['column.html'] = html({
  title: 'Column · minimal demo',
  cls: 'tiles',
  main: `  <h1 class="title" style="text-align: center">Column</h1>
  <div data-gallery="column" style="--gallery-column: 520px">${tiles(7, 'lift')}
  </div>
${hint('Scroll down through the tiles. Click or tap one to open it.')}`,
});

// ---- the two transitions of a Gallery: the same three tiles, the same page but for one word ----
for (const [kind, text] of [['lift', 'Click or tap a tile: it grows alone, the others fade. Escape or Back returns.'], ['dive', 'Click or tap a tile: the whole Gallery grows with it. Escape or Back returns.']]) {
  out[`${kind}.html`] = html({
    title: `${kind === 'lift' ? 'Lift' : 'Dive'} · minimal demo`,
    cls: 'tiles tiles--middle',
    main: `  <div data-gallery="grid" style="--gallery-columns: 3">${tiles(3, kind)}
  </div>
${hint(text)}`,
  });
}

for (const [file, text] of Object.entries(out)) await writeFile(new URL(file, import.meta.url), text);
console.log(Object.keys(out).join(' '));
