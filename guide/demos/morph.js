/* Morph: the idea (a link opens its page in place) and its elements, the Cover, the Tile and the Porthole. */
(function (G) {
  'use strict';

  /** A page's first screen. The page, its tile and its porthole all use this one function, as the demo does (packages/morph/demo/render.ts). */
  function cover(colour, word) {
    return G.h('div', 'po-cover m-c-' + colour, G.h('i', 'po-tag'), G.shot(), G.word(word));
  }
  /** What follows the Cover on a page: a heading and text. */
  function article() { return G.h('div', 'po-article', G.h('b'), G.lines(4), G.lines(3)); }

  /* Morph: a tile grows into the next page's Cover, then the address and <main> are swapped; Escape plays it backwards. */
  G.demo('morph', {
    duration: 12000,
    rest: 0.2,
    steps: [
      [0, 'A page with links to other pages. The row at the bottom shows what the browser has loaded.'],
      [0.1, 'A click: a copy of the next page’s first screen grows out of the tile until it fills the window.'],
      [0.32, 'Now the page is swapped underneath. The address and the content change, the header stays, and nothing reloads.'],
      [0.46, 'It is a real page with its own address, and it scrolls.'],
      [0.64, 'Escape or Back: its first screen returns, the old page is swapped in, and the picture shrinks onto its tile.'],
    ],
    setup: function (stage, G) {
      var tiles = [['blue', 'Ledger'], ['violet', 'Atlas'], ['pink', 'Harbor']].map(function (c, i) {
        return G.h('div', { class: 'po-tile', vars: { i: i } }, cover(c[0], c[1]));
      });
      var gallery = G.h('div', 'po-main po-main--grid', G.word('Work'), tiles[0], tiles[1], tiles[2]);
      var work = G.h('div', 'po-main', G.h('div', 'po-roll', cover('violet', 'Atlas'), article()));
      var layer = cover('violet', 'Atlas');
      layer.classList.add('po-layer');
      var flash = G.h('div', 'po-flash', G.h('span', { text: 'content swapped' }));
      var header = G.h('div', 'po-header', G.h('i'), G.h('i'), G.h('i'), G.h('i'));
      var address = G.h('div', 'po-address');
      var cell = function (name) { var v = G.value(''); return { el: G.h('div', 'po-cell', G.note(name), v), v: v }; };
      var a = cell('address'), m = cell('content'), hd = cell('header');
      var wheel = G.input('wheel'), esc = G.input('key', 'Esc'), cursor = G.pointer('cursor');
      hd.v.textContent = 'the same';
      stage.append(
        G.h('div', 'po-browser', address, G.h('div', 'po-view', gallery, work, layer, flash, header)),
        G.h('div', 'po-state', a.el, m.el, hd.el), wheel, esc, cursor);
      return function (t) {
        var grow = G.move(t, 0.12, 0.29) - G.move(t, 0.77, 0.92);
        var there = t >= 0.33 && t < 0.725;           // which page is in <main>
        var address_ = t >= 0.33 && t < 0.655 ? '/work/atlas.html' : '/grid.html'; // Back changes the address first
        var fade = t < 0.5 ? 1 : G.seg(t, 0.66, 0.7); // scrolled away from its Cover: a copy fades in over the page first
        var layerOn = (t > 0.12 && t < 0.4) || (t >= 0.66 && t < 0.92);
        address.textContent = address_;
        a.v.textContent = address_;
        m.v.textContent = there ? 'Atlas' : 'Work';
        G.css(gallery, { visibility: there ? 'hidden' : 'visible' });
        G.css(work, { visibility: there ? 'visible' : 'hidden' });
        G.vars(work, { s: G.move(t, 0.48, 0.56) });
        G.css(layer, { visibility: layerOn ? 'visible' : 'hidden', opacity: fade });
        G.vars(layer, { k: grow });
        tiles.forEach(function (el, i) { G.css(el, i === 1 ? { visibility: layerOn || there ? 'hidden' : 'visible' } : { opacity: 1 - grow }); });
        var swap = Math.max(G.clamp(G.pulse(t, 0.375, 0.05) * 2), G.clamp(G.pulse(t, 0.745, 0.025) * 2));
        G.css(flash, { opacity: swap });
        G.vars(m.el, { on: swap });
        G.vars(a.el, { on: Math.max(G.clamp(G.pulse(t, 0.375, 0.05) * 2), G.clamp(G.pulse(t, 0.68, 0.03) * 2)) });
        G.vars(cursor, { x: G.lerp(0.62, 0.52, G.move(t, 0.02, 0.09)), y: G.lerp(0.72, 0.5, G.move(t, 0.02, 0.09)), on: G.pulse(t, 0.115, 0.03) });
        G.css(cursor, { opacity: 1 - G.seg(t, 0.15, 0.18) + G.seg(t, 0.95, 0.98) });
        if (t > 0.5) G.vars(cursor, { x: 0.62, y: 0.72 });
        G.vars(wheel, { on: G.pulse(t, 0.49, 0.03) });
        G.vars(esc, { on: G.pulse(t, 0.65, 0.03) });
      };
    },
  });

  /* Cover and Tile: the page's first screen leaves the page and is scaled down into a tile's box; opening is the same way back. */
  G.demo('cover', {
    duration: 9000,
    rest: 0.55,
    steps: [
      [0, 'Every page begins with one full screen, its Cover. The gallery on the right has an empty tile for it.'],
      [0.12, 'The tile gets the same Cover at full size, and the gallery scales it down until it fits the box.'],
      [0.4, 'So the small picture is exactly the page it opens. Only the scale differs.'],
      [0.67, 'A click opens the page: the scale goes back to 1, and the picture lands on the page’s own first screen.'],
    ],
    setup: function (stage, G) {
      var copy = cover('violet', 'Atlas');
      copy.classList.add('po-copy');
      var corner = function (y1, y2) { return G.svg('line', { x1: 62, y1: y1, x2: 73, y2: y2 }); };
      var lines = G.svg('svg', { class: 'po-lines', viewBox: '0 0 100 100', preserveAspectRatio: 'none' }, corner(10, 35.6), corner(68, 58.8));
      var scale = G.value('');
      scale.classList.add('po-scale');
      var size = G.value('1440 px wide'), small = G.value('576 px wide');
      size.classList.add('po-size'); small.classList.add('po-small');
      var name = G.note('Cover: a page’s first screen'), tile = G.note('Tiles in a gallery');
      name.classList.add('po-name'); tile.classList.add('po-name2');
      var box = function (i, inner) { return G.h('div', { class: 'po-box', vars: { i: i } }, inner); };
      var cursor = G.pointer('cursor');
      stage.append(
        G.h('div', 'po-sheet', article()), G.h('div', 'po-full', cover('violet', 'Atlas')),
        box(0, cover('blue', 'Ledger')), box(1), box(2, cover('pink', 'Harbor')),
        lines, copy, name, tile, size, small, scale, cursor);
      return function (t) {
        var k = G.move(t, 0.14, 0.36) - G.move(t, 0.7, 0.92), hold = G.seg(t, 0.36, 0.42) - G.seg(t, 0.66, 0.7);
        G.vars(copy, { k: k });
        G.css(copy, { visibility: k > 0 ? 'visible' : 'hidden' });
        G.css(lines, { opacity: hold });
        G.css(small, { opacity: hold });
        // the gallery's variable while the tile is made; opening scales a copy of the Cover, so it is a plain scale there
        scale.textContent = (t < 0.7 ? '--tile-scale: ' : 'scale: ') + G.lerp(1, 0.4, k).toFixed(2);
        G.css(scale, { opacity: k > 0 ? 1 : 0 });
        var go = G.move(t, 0.58, 0.66);
        G.vars(cursor, { x: G.lerp(0.67, 0.84, go), y: G.lerp(0.86, 0.5, go), on: G.pulse(t, 0.685, 0.03) });
        G.css(cursor, { opacity: G.seg(t, 0.56, 0.59) - G.seg(t, 0.74, 0.78) });
      };
    },
  });

  /* Porthole: the box scrolls with the page, the Cover inside is fixed to the window; a click grows the box to the whole window. */
  G.demo('porthole', {
    duration: 12000,
    rest: 0.285,
    steps: [
      [0, 'The faint picture is the next page’s first screen, held still behind this page. You normally do not see it.'],
      [0.1, 'Scrolling moves the box with the page. The picture stays where it is, so the box uncovers another part of it.'],
      [0.44, 'A click on the box: it grows until it fills the whole window.'],
      [0.62, 'The next page is open, and it looks exactly like this picture.'],
      [0.71, 'Escape: the picture shrinks back into the box, at the same place in the page.'],
    ],
    setup: function (stage, G) {
      var ghost = cover('pink', 'Harbor'), seen = cover('pink', 'Harbor');
      ghost.classList.add('po-ghost'); seen.classList.add('po-seen');
      var edge = G.h('div', 'po-edge');
      var page = G.h('div', 'po-page', article(), G.h('div', 'po-next', article()));
      var fixed = G.note('picture: stays'), moves = G.note('box: moves');
      fixed.classList.add('po-fixed'); moves.classList.add('po-moves');
      var wheel = G.input('wheel'), esc = G.input('key', 'Esc'), cursor = G.pointer('cursor');
      stage.append(G.h('div', 'po-window', ghost, page, seen, edge), fixed, moves, wheel, esc, cursor);
      var downs = [0.12, 0.21, 0.3], ups = [0.89, 0.93];
      return function (t) {
        var s = 0;
        downs.forEach(function (a) { s += 0.24 * G.move(t, a, a + 0.06); });
        ups.forEach(function (a) { s -= 0.36 * G.move(t, a, a + 0.04); });
        var k = G.move(t, 0.47, 0.6) - G.move(t, 0.73, 0.85);
        var top = 0.78 - s, m = 1 - k;
        var rect = { t: top * m, r: 0.07 * m, b: (1 - top - 0.55) * m, l: 0.07 * m };
        G.vars(page, { s: s });
        // a box below the fold has a negative bottom inset; the window clips it
        var pct = function (x) { return (x * 100).toFixed(3) + '%'; };
        G.css(seen, { clipPath: 'inset(' + [rect.t, rect.r, rect.b, rect.l].map(pct).join(' ') + ')' });
        G.css(edge, { top: pct(rect.t), right: pct(rect.r), bottom: pct(rect.b), left: pct(rect.l) });
        G.vars(moves, { y: Math.min(0.78, (Math.max(0, top) + Math.min(1, top + 0.55)) / 2) });
        G.css(moves, { opacity: 1 - G.clamp(k * 4) });
        G.css(fixed, { opacity: 1 - G.clamp(k * 4) });
        var on = 0;
        downs.concat(ups).forEach(function (a) { on = Math.max(on, G.pulse(t, a + 0.01, 0.025)); });
        G.vars(wheel, { on: on, dir: t < 0.5 ? 1 : -1 });
        G.vars(esc, { on: G.pulse(t, 0.725, 0.03) });
        G.vars(cursor, { x: 0.6, y: G.lerp(0.9, 0.42, G.move(t, 0.38, 0.44) - G.move(t, 0.86, 0.96)), on: G.pulse(t, 0.46, 0.03) });
      };
    },
  });
})(window.Guide);
