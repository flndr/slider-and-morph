/*
 * Morph's three page transitions side by side: Lift, Dive, Reveal. All three open the same page (violet, "Notes") from a
 * click and go back with Escape, on the same timeline, so only the movement differs. The stage is the browser window.
 * Opening is played three times slower than the libraries' 700 ms, going back at full speed.
 */
(function (G) {
  'use strict';

  var MS = 10000;
  var CLICK = 0.16, OPEN = [0.17, 0.38], ESC = 0.64, CLOSE = [0.65, 0.72]; // 2100 ms, 700 ms

  /** How far the page is open at t: 0 the tile or window, 1 the whole screen. */
  function opened(t) { return G.move(t, OPEN[0], OPEN[1]) - G.move(t, CLOSE[0], CLOSE[1]); }
  /** 1 while a move runs, with short ends. */
  function moving(t) { return G.seg(t, OPEN[0], OPEN[0] + 0.02) - G.seg(t, OPEN[1], OPEN[1] + 0.02) + G.seg(t, ESC, CLOSE[0]) - G.seg(t, CLOSE[1], CLOSE[1] + 0.02); }

  /** A page's first screen: its colour, its giant word, a picture. A tile is the same thing, scaled down. */
  function cover(colour, word) {
    return G.h('div', 'tr-cover m-c-' + colour, G.word(word), G.shot());
  }
  /** Puts a full-size cover into a box (x, y, w in fractions of the screen) by transform, as the libraries do. */
  function place(el, x, y, w) { el.style.transform = 'translate(' + x * 100 + '%, ' + y * 100 + '%) scale(' + w + ')'; }
  /** The outline of the box the page was opened from. */
  function origin(b) { return G.h('div', { class: 'tr-from', vars: { x: b.x, y: b.y, w: b.w, h: b.h } }); }
  /** The page's heading and a line of text. */
  function heading(text) { return G.h('div', 'tr-head', G.h('b', { text: text }), G.h('i')); }
  /** Cursor, Escape key: from (x0, y0) to the click at (x1, y1) and away again. */
  function inputs(stage, x0, y0, x1, y1) {
    var cursor = G.pointer('cursor'), key = G.input('key', 'Esc');
    stage.append(key, cursor);
    return function (t) {
      var k = G.move(t, 0.08, 0.14) - G.move(t, 0.82, 0.9);
      G.vars(cursor, { x: G.lerp(x0, x1, k), y: G.lerp(y0, y1, k), on: G.pulse(t, CLICK, 0.025) });
      var on = G.pulse(t, ESC, 0.03);
      G.vars(key, { on: on });
      key.style.opacity = (G.seg(t, OPEN[1], OPEN[1] + 0.03) - G.seg(t, CLOSE[0], CLOSE[0] + 0.03)) * (0.6 + 0.4 * on);
    };
  }

  /* Lift: one tile of a Grid grows to the screen by transform on a layer above the page; the others only fade. */
  G.demo('lift', {
    duration: MS,
    rest: 0.257,
    steps: [
      [0, 'A Grid of tiles. Each tile is the first screen of its page, small.'],
      [CLICK, 'A click. Only this tile moves: it grows from its place, slowed down here. The others stay where they are and fade.'],
      [OPEN[1], 'The tile fills the screen. It is the page now.'],
      [ESC, 'Escape or Back: the page shrinks onto its tile and the others fade in again. This is the real speed, 0.7 seconds.'],
      [CLOSE[1], 'Every tile is back where it was.'],
    ],
    setup: function (stage, G) {
      var W = 0.28, X = [0.05, 0.36, 0.67], Y = [0.27, 0.6];
      var others = [['lime', 'Shop', 0, 0], ['orange', 'Maps', 1, 0], ['cyan', 'Team', 2, 0], ['pink', 'Blog', 0, 1], ['green', 'Work', 2, 1]].map(function (o) {
        var el = cover(o[0], o[1]);
        place(el, X[o[2]], Y[o[3]], W);
        return el;
      });
      var from = { x: X[1], y: Y[1], w: W, h: W };
      var one = cover('violet', 'Notes'), box = origin(from), read = G.h('div', 'tr-read', G.value(''), G.value(''));
      stage.append(heading('All pages'));
      stage.append.apply(stage, others);
      stage.append(one, box, read);
      var hands = inputs(stage, 0.9, 0.12, 0.54, 0.76);
      return function (t) {
        var p = opened(t);
        place(one, from.x * (1 - p), from.y * (1 - p), W + (1 - W) * p);
        others.forEach(function (el) { el.style.opacity = 1 - p; });
        box.style.opacity = moving(t);
        read.style.opacity = moving(t);
        read.children[0].textContent = 'tile: scale(' + (W + (1 - W) * p).toFixed(2) + ')';
        read.children[1].textContent = 'others: opacity ' + (1 - p).toFixed(2);
        hands(t);
      };
    },
  });

  /* Dive: the Strip itself is scaled round the clicked tile; every tile grows by the same factor and nothing fades. */
  G.demo('dive', {
    duration: MS,
    rest: 0.25,
    steps: [
      [0, 'A Strip of tiles in a row. Each tile is the first screen of its page, small.'],
      [CLICK, 'A click. The whole Strip grows, slowed down here. The neighbours fly out past the edges and nothing fades.'],
      [OPEN[1], 'The clicked tile fills the screen. It is the page now, and its neighbours are outside.'],
      [ESC, 'Escape or Back: the Strip zooms out again and the neighbours come back in. This is the real speed, 0.7 seconds.'],
      [CLOSE[1], 'The whole row is back where it was.'],
    ],
    setup: function (stage, G) {
      var W = 0.38, Y = 0.36, from = { x: 0.455, y: Y, w: W, h: W }, s = 1 / W;
      var strip = G.h('div', 'tr-strip');
      [['cyan', 'Team', -0.355], ['orange', 'Maps', 0.05], ['violet', 'Notes', from.x], ['lime', 'Shop', 0.86]].forEach(function (o) {
        var el = cover(o[0], o[1]);
        place(el, o[2], Y, W);
        strip.append(el);
      });
      var box = origin(from), read = G.h('div', 'tr-read', G.value(''));
      stage.append(heading('All pages'), strip, box, read);
      var hands = inputs(stage, 0.9, 0.16, 0.7, 0.6);
      return function (t) {
        var p = opened(t), k = 1 + (s - 1) * p;
        strip.style.transform = 'translate(' + -s * from.x * p * 100 + '%, ' + -s * from.y * p * 100 + '%) scale(' + k + ')';
        box.style.opacity = moving(t);
        read.style.opacity = moving(t);
        read.children[0].textContent = 'whole strip: scale(' + k.toFixed(2) + ')';
        hands(t);
      };
    },
  });

  /* Reveal: the next page's first screen stands still behind the page; only the clip-path of its window opens. */
  G.demo('reveal', {
    duration: MS,
    rest: 0.257,
    steps: [
      [0, 'A Porthole: a window in this page. The next page stands still behind it, at full size.'],
      [0.07, 'Scrolling moves the window. The picture in it stays where it is.'],
      [CLICK, 'A click. Only the edges of the window move, outwards, slowed down here. The picture neither moves nor grows.'],
      [OPEN[1], 'The window is as large as the screen. The next page is open.'],
      [ESC, 'Escape or Back: the edges close onto the Porthole again, at the place the page was scrolled to. This is the real speed, 0.7 seconds.'],
    ],
    setup: function (stage, G) {
      var SCROLL = 0.3, from = { x: 0.2, y: 0.27, w: 0.52, h: 0.48 };
      var page = G.h('div', 'tr-page', heading('This page'), G.lines(3), G.h('div', { class: 'tr-next', text: 'Next: Notes' }), G.lines(3));
      var next = cover('violet', 'Notes'), edge = G.h('div', 'tr-edge'), box = origin(from);
      var read = G.h('div', 'tr-read', G.value('')), wheel = G.input('wheel');
      stage.append(page, next, edge, box, read, wheel);
      var hands = inputs(stage, 0.88, 0.16, 0.6, 0.6);
      return function (t) {
        var p = opened(t), s = G.move(t, 0.07, 0.12) - G.move(t, 0.88, 0.94);
        page.style.transform = 'translateY(' + -s * SCROLL * 100 + '%)';
        // the window's edges, as fractions of the screen from the top, right, bottom and left
        var top = from.y + (1 - s) * SCROLL, m = 1 - p;
        var e = [top * m, (1 - from.x - from.w) * m, (1 - top - from.h) * m, from.x * m];
        next.style.clipPath = 'inset(' + e.map(function (v) { return v * 100 + '%'; }).join(' ') + ')';
        G.vars(edge, { t: e[0], r: e[1], b: e[2], l: e[3] });
        edge.style.opacity = 1 - G.seg(p, 0.97, 1);
        box.style.opacity = moving(t);
        read.style.opacity = moving(t);
        read.children[0].textContent = 'window: inset(' + e.map(function (v) { return Math.round(v * 100) + '%'; }).join(' ') + ')';
        G.vars(wheel, { on: Math.max(G.pulse(t, 0.07, 0.025), G.pulse(t, 0.88, 0.025)), dir: t < 0.5 ? 1 : -1 });
        wheel.style.opacity = (1 - G.seg(t, 0.13, 0.15) + G.seg(t, 0.8, 0.82)) * (0.45 + 0.55 * Math.max(G.pulse(t, 0.07, 0.025), G.pulse(t, 0.88, 0.025)));
        hands(t);
      };
    },
  });
})(window.Guide);
