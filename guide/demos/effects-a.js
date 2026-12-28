/*
 * Track effects, first half: Card, Zoom out, Beside (demo/card.css, stages a, b, c). The stage is the browser window itself.
 * All three play the same gestures (step mode): one down to stop 1, one down to stop 2, two back up.
 */
(function (G) {
  'use strict';

  /* The shared timeline: a = --track-a, b = --track-b, and the wheel that causes them. */
  var A = 0.1, B = 0.38, B_BACK = 0.68, A_BACK = 0.85, LEN = 0.12;
  function track(t) {
    return {
      a: G.move(t, A, A + LEN) - G.move(t, A_BACK, A_BACK + LEN),
      b: G.move(t, B, B + LEN) - G.move(t, B_BACK, B_BACK + LEN),
      on: Math.max(G.pulse(t, A, 0.03), G.pulse(t, B, 0.03), G.pulse(t, B_BACK, 0.03), G.pulse(t, A_BACK, 0.03)),
      dir: t < 0.6 ? 1 : -1,
    };
  }

  /* The wheel and the two values. Laid twice, on the ground and on the picture, so each part has the colour of what is under it. */
  function readout() {
    var a = G.value(''), b = G.value(''), wheel = G.input('wheel');
    return {
      el: G.h('div', 'fx-read', G.h('div', 'fx-vals', a, b), wheel),
      set: function (s) {
        a.textContent = '--track-a: ' + s.a.toFixed(2);
        b.textContent = '--track-b: ' + s.b.toFixed(2);
        G.vars(wheel, { on: s.on, dir: s.dir });
      },
    };
  }

  /* A Window (src/track.css): from the whole screen to box [x, y, w, h] by k; what is inside keeps its size and is cropped. */
  function clip(el, box, k) {
    var x = k * box[0], y = k * box[1], w = 1 + k * (box[2] - 1), h = 1 + k * (box[3] - 1);
    el.style.clipPath = 'inset(' + [y, 1 - x - w, 1 - y - h, x].map(function (v) { return (Math.max(0, v) * 100).toFixed(3) + '%'; }).join(' ') + ')';
  }

  function pic(colour, text) { return G.screen(colour, G.word(text), G.shot()); }

  /* Card: a Window closes round the middle of the page; the word fades and grows, the screenshot rises; then a caption. */
  G.demo('card', {
    duration: 10000,
    rest: 0.58,
    steps: [
      [0, 'A page fills the browser window.'],
      [0.1, 'One notch of the wheel: the edges close in to a card. The page is cropped, not made smaller; its word fades and its screenshot rises.'],
      [0.38, 'The next notch: a caption appears under the card.'],
      [0.68, 'Back up, the caption goes first.'],
      [0.85, 'One more notch up opens the card into the full page.'],
    ],
    setup: function (stage, G) {
      var ground = readout(), over = readout();
      var win = G.h('div', 'fx-win', pic('pink', 'Hello'));
      win.firstChild.append(over.el);
      stage.append(ground.el, win, G.h('div', { class: 'm-note fx-cap', text: 'The caption of Hello' }));
      return function (t) {
        var s = track(t);
        ground.set(s); over.set(s);
        G.vars(stage, { a: s.a, b: s.b });
        clip(win, [0.21, 0.16, 0.58, 0.68], s.a);
      };
    },
  });

  /* Zoom out: the page is scaled with all it holds, down to one tile in a row; then the row moves one on, and that tile is scaled up. */
  G.demo('zoom-out', {
    duration: 11000,
    rest: 0.3,
    steps: [
      [0, 'Page Two fills the browser window.'],
      [0.1, 'One notch of the wheel: the whole page shrinks with everything on it. It was one tile in a row all along.'],
      [0.38, 'The next notch: the row moves one tile on, then page Three grows.'],
      [0.5, 'Page Three fills the browser window.'],
      [0.68, 'Up plays it backwards: out to the row, back to page Two, and in again.'],
    ],
    setup: function (stage, G) {
      var ground = readout(), over = readout();
      var row = G.h('div', 'fx-row');
      [['lime', 'One'], ['violet', 'Two'], ['red', 'Three'], ['cyan', 'Four'], ['yellow', 'Five']].forEach(function (p) {
        row.append(G.h('div', 'fx-tile', pic(p[0], p[1]), G.h('div', { class: 'fx-name', text: p[1] })));
      });
      over.el.classList.add('fx-read--over');
      stage.append(ground.el, row, over.el);
      return function (t) {
        var s = track(t);
        ground.set(s); over.set(s);
        var pan = G.clamp(s.b * 2), zin = G.clamp(s.b * 2 - 1); // first half of stop 2: the pan; second half: the zoom
        var scale = 1 - 0.74 * (s.a - zin);
        G.vars(row, { s: scale, pan: pan, name: (1 - scale) / 0.74 });
        clip(over.el, [0.37, 0.37, 0.26, 0.26], (1 - scale) / 0.74);
        over.el.style.color = pan < 0.5 ? '#ffffff' : '#0a0a0a'; // the words' colour on violet, on red
      };
    },
  });

  /* Beside: a Window closes toward the right and leaves room for the page's text; then the next picture slides up inside it. */
  G.demo('beside', {
    duration: 10000,
    rest: 0.3,
    steps: [
      [0, 'The first project fills the browser window.'],
      [0.1, 'One notch of the wheel: the edges close in toward the right. The screenshot stays where it is, and the text arrives in the free space.'],
      [0.38, 'The next notch: the second project slides up inside the same window. Its text replaces the first.'],
      [0.68, 'Up brings the first project back.'],
      [0.85, 'One more notch up opens it to the full page.'],
    ],
    setup: function (stage, G) {
      var ground = readout(), over = readout();
      var pics = G.h('div', 'fx-pics', pic('green', 'One'), pic('orange', 'Two'));
      pics.firstChild.append(over.el);
      var win = G.h('div', 'fx-win', pics);
      var texts = ['One', 'Two'].map(function (w, i) {
        return G.h('div', 'fx-text fx-text--' + (i + 1), G.h('div', { class: 'fx-title', text: 'Project ' + w }), G.lines(3 + i));
      });
      stage.append(ground.el, texts[0], texts[1], win);
      return function (t) {
        var s = track(t);
        ground.set(s); over.set(s);
        G.vars(stage, { a: s.a, b: s.b });
        clip(win, [0.48, 0.14, 0.47, 0.72], s.a);
      };
    },
  });
})(window.Guide);
