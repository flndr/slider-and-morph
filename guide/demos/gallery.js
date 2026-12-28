/*
 * The Gallery's three layouts: grid, strip, column. The same seven tiles (the morph demo's projects) arranged three ways.
 * Sizes are fractions of the browser window, from packages/morph/src/gallery.css and packages/morph/demo/demo.css at 1440 × 900:
 * side padding 72 px, gap 24 px, a tile has the window's own proportions, its caption (10 + 21 px) stands under it.
 */
(function (G) {
  'use strict';

  var COLOURS = ['violet', 'blue', 'red', 'teal', 'pink', 'yellow', 'green'];
  var PAD = 0.05;            // --pad: 5vw
  var GAP_X = 24 / 1440;     // --gallery-gap, of the window's width
  var STRIP_W = 0.38;        // --gallery-tile: 38vw
  var STRIP_STEP = STRIP_W + GAP_X;
  var STRIP_TOP = 0.42;      // where the row starts under the heading (shortened: the demo's heading is taller)

  /* A tile: its page's first screen in miniature, the caption under it. */
  function tile(colour, i) {
    var view = G.h('div', 'gal-view m-c-' + colour, G.h('div', 'gal-tag'), G.shot(), G.h('div', { class: 'gal-no', text: String(i + 1) }));
    return G.h('div', 'gal-tile', view, G.h('div', 'gal-cap', G.h('i'), G.h('i')));
  }
  /* Puts a tile's picture at x, y with size w, h, all in fractions of the window. */
  function place(el, x, y, w, h) { G.vars(el, { x: x, y: y, w: w, h: h }); }
  /* The browser window: its ground, whatever scrolls in it, the frame that dims the rest. Its box: --vx --vy --vw --vh. */
  function win(box, content) {
    return G.vars(G.h('div', 'm-win', G.h('div', 'gal-ground'), content, G.h('div', 'm-frame')), box);
  }
  function heading() { return G.h('div', 'gal-head', G.h('b'), G.h('i')); }

  var glide = G.bezier(0.1, 0.6, 0.3, 1); // a browser's own scrolling: off at once, slowing down (no library moves these)
  function scroll(t, a, b) { return glide(G.seg(t, a, b)); }

  /* Grid: three tiles to a row; the page scrolls down through the rows as any page does. */
  G.demo('grid', {
    duration: 10000,
    rest: 0,
    steps: [
      [0, 'Seven tiles stand in rows of three. The frame is the browser window; what is outside it is dimmed.'],
      [0.12, 'Each notch of the wheel scrolls the page a little, and the rows move up with it.'],
      [0.4, 'The last row holds what is left over. Every tile has now been in view.'],
      [0.66, 'Scrolling up brings the first row back.'],
    ],
    setup: function (stage, G) {
      var w = (1 - 2 * PAD - 2 * GAP_X) / 3, top = 0.32, row = w + (31 + 24) / 900;
      var page = G.h('div', 'gal-move', heading());
      COLOURS.forEach(function (c, i) {
        var el = tile(c, i);
        place(el, PAD + (i % 3) * (w + GAP_X), top + Math.floor(i / 3) * row, w, w);
        page.append(el);
      });
      var end = top + 3 * row + 0.03 - 1; // how far the page can scroll
      var wheel = G.input('wheel');
      stage.append(win({ vx: 0.05, vy: 0.12, vw: 0.6, vh: 0.6 }, page), G.h('div', 'gal-side', G.value('--gallery-columns'), G.value('3')), wheel);
      var down = [0.12, 0.2, 0.28], up = [0.66, 0.74, 0.82];
      return function (t) {
        var k = 0, on = 0;
        down.forEach(function (a) { k += scroll(t, a, a + 0.07) / 3; on = Math.max(on, G.pulse(t, a, 0.03)); });
        up.forEach(function (a) { k -= scroll(t, a, a + 0.07) / 3; on = Math.max(on, G.pulse(t, a, 0.03)); });
        G.vars(page, { sy: -k * end });
        G.vars(wheel, { on: on, dir: t < 0.5 ? 1 : -1 });
      };
    },
  });

  /* Strip: one row, wider than the window; sideways input moves it and it comes to rest with a tile at the snap line. */
  G.demo('strip', {
    duration: 12000,
    rest: 0.46,
    steps: [
      [0, 'All seven tiles stand in one row. The window shows two and a half; the others wait beyond its edge.'],
      [0.08, 'Shift and the wheel move the row sideways, here by one tile. The heading stays where it is.'],
      [0.24, 'A finger or a trackpad pushes the row freely.'],
      [0.34, 'Let go, and the row slides on until a tile stands at the line on the left.'],
      [0.54, 'A long swipe passes several tiles, up to the end of the row or back to its start.'],
    ],
    setup: function (stage, G) {
      var row = G.h('div', 'gal-move');
      COLOURS.forEach(function (c, i) {
        var el = tile(c, i);
        place(el, PAD + i * STRIP_STEP, STRIP_TOP, STRIP_W, STRIP_W);
        row.append(el);
      });
      var VX = 0.25, VW = 0.5, last = (2 * PAD + 7 * STRIP_W + 6 * GAP_X - 1) / STRIP_STEP; // the end of the scroller, in tiles
      var line = G.h('div', 'gal-snap', G.note('a tile stops here'));
      var shift = G.input('key', 'Shift'), wheel = G.input('wheel'), finger = G.pointer('touch');
      var box = win({ vx: VX, vy: 0.14, vw: VW, vh: VW }, G.h('div', 'gal-move', heading(), row));
      box.append(line);
      stage.append(box, shift, wheel, finger);
      G.vars(finger, { y: 0.14 + VW * (STRIP_TOP + STRIP_W * 0.55) });

      // the swipes: finger down at a, let go at b, at rest at c; the row goes from → drag (under the finger) → to
      var swipes = [
        { a: 0.24, b: 0.34, c: 0.41, from: 1, drag: 1.65, to: 2, x: 0.62 },
        { a: 0.54, b: 0.61, c: 0.71, from: 2, drag: 3.3, to: last, x: 0.68 },
        { a: 0.78, b: 0.84, c: 0.94, from: last, drag: last - 1.4, to: 0, x: 0.32 },
      ];
      return function (t) {
        var pos = scroll(t, 0.08, 0.16), on = 0, x = swipes[0].x;
        swipes.forEach(function (s) {
          if (t < s.a) return;
          var held = G.lerp(s.from, s.drag, G.seg(t, s.a, s.b));
          pos = G.lerp(held, s.to, scroll(t, s.b, s.c));
          x = s.x - (held - s.from) * STRIP_STEP * VW; // the finger and the row move together
          on = Math.min(G.seg(t, s.a - 0.0001, s.a), 1 - G.seg(t, s.b, s.b + 0.02));
        });
        G.vars(row, { sx: -pos * STRIP_STEP });
        G.vars(finger, { x: x, on: on });
        G.css(finger, { opacity: on });
        var key = G.pulse(t, 0.085, 0.045);
        G.vars(shift, { on: Math.min(1, key * 2) });
        G.vars(wheel, { on: G.pulse(t, 0.085, 0.03) });
        // the line lights as a tile arrives at it
        G.vars(line, { on: Math.max(G.pulse(t, 0.15, 0.05), G.pulse(t, 0.41, 0.06), G.pulse(t, 0.93, 0.05)) });
      };
    },
  });

  /* Column: the phone's layout, and the switch: one Gallery is a row on a wide window and a column under 760 px. */
  G.demo('column', {
    duration: 13000,
    rest: 0.56,
    steps: [
      [0, 'On a wide window this set of tiles is a row that moves sideways.'],
      [0.07, 'The window gets narrower, and the tiles take on its new shape.'],
      [0.17, 'Below 760 pixels the row turns into a column: one tile above the other.'],
      [0.42, 'On the phone the page simply scrolls down through the tiles.'],
      [0.86, 'A wide window makes it a row again.'],
    ],
    setup: function (stage, G) {
      // the window: 1056 × 660 px, narrowed to a phone's 390 × 660; drawn 56 % of the stage high all the time
      var H = 0.56, VY = 0.15, WIDE = 1056, PHONE = 390, SWITCH = 750, TALL = 660, TOP = 0.3;
      var move = G.h('div', 'gal-move', heading());
      var tiles = COLOURS.map(function (c, i) { var el = tile(c, i); move.append(el); return el; });
      var box = win({ vy: VY, vh: H }, move);
      var width = G.value(''), layout = G.value('');
      var cursor = G.pointer('cursor'), finger = G.pointer('touch');
      stage.append(box, G.h('div', 'gal-read', width, layout), cursor, finger);
      G.vars(cursor, { y: VY + H * 0.62 });

      var swipes = [ // finger down, let go, at rest; the page goes from → drag (under the finger) → to, in tiles
        { a: 0.42, b: 0.47, c: 0.54, from: 0, drag: 0.5, to: 1.18, y: 0.6 },
        { a: 0.61, b: 0.66, c: 0.72, from: 1.18, drag: 1.7, to: 2.35, y: 0.6 },
        { a: 0.77, b: 0.81, c: 0.86, from: 2.35, drag: 1.75, to: 0, y: 0.28 },
      ];
      return function (t) {
        // the width in px: to the switch, on to the phone, and back the same way
        var narrow = G.move(t, 0.07, 0.17), phone = G.move(t, 0.24, 0.32), back = G.move(t, 0.87, 0.9), wide = G.move(t, 0.94, 0.98);
        var px = WIDE + (SWITCH - WIDE) * (narrow - wide) + (PHONE - SWITCH) * (phone - back);
        var k = G.move(t, 0.17, 0.24) - G.move(t, 0.9, 0.94); // 0 a row, 1 a column (the browser switches at once; drawn slower)
        var vw = H * px / WIDE;
        G.vars(box, { vx: (1 - vw) / 2, vw: vw });

        var gap = 24 / px, cw = 1 - 2 * PAD, step = cw + (31 + 24) / TALL;
        tiles.forEach(function (el, i) {
          place(el, PAD + G.lerp(i * (STRIP_W + gap), 0, k), G.lerp(STRIP_TOP, TOP + i * step, k), G.lerp(STRIP_W, cw, k), G.lerp(STRIP_W, cw, k));
        });

        var pos = 0, on = 0, y = 0.6;
        swipes.forEach(function (s) {
          if (t < s.a) return;
          var held = G.lerp(s.from, s.drag, G.seg(t, s.a, s.b));
          pos = G.lerp(held, s.to, scroll(t, s.b, s.c));
          y = s.y - (held - s.from) * step * H;
          on = Math.min(G.seg(t, s.a - 0.0001, s.a), 1 - G.seg(t, s.b, s.b + 0.02));
        });
        G.vars(move, { sy: -pos * step });
        G.vars(finger, { x: 0.53, y: y, on: on });
        G.css(finger, { opacity: on });

        var hold = Math.max(Math.min(G.seg(t, 0.04, 0.07), 1 - G.seg(t, 0.32, 0.35)), Math.min(G.seg(t, 0.84, 0.87), 1 - G.seg(t, 0.98, 1)));
        G.vars(cursor, { x: (1 + vw) / 2, on: hold });
        G.css(cursor, { opacity: hold });
        width.textContent = 'window ' + Math.round(px) + ' px';
        layout.textContent = k > 0 && px <= 760 ? 'layout column' : 'layout strip';
      };
    },
  });
})(window.Guide);
