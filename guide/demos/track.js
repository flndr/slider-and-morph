/* The Track and its pieces: a stage held while the page passes its steps; the two modes; the Window. */
(function (G) {
  'use strict';

  /* The picture on the stage in `track` and `modes`: a square that crosses with a and grows with b. */
  function picture() { return G.screen('lime', G.h('div', 'tr-square')); }
  /* --track-a and --track-b from --track-t, as track.css clamps them. */
  function ab(t) { return { a: G.clamp(t), b: G.clamp(t - 1) }; }

  /* Track: the page scrolls, the stage stays in the window (sticky) until its track ends; t, a and b run meanwhile. */
  G.demo('track', {
    duration: 12000,
    rest: 0.345,
    steps: [
      [0, 'A track is three screens tall: a stage with a picture on it, then two empty steps. The outlined frame is the browser window.'],
      [0.09, 'The page moves up one screen. The stage stays in the window and the first step passes behind it. The value a runs from 0 to 1 and moves the square.'],
      [0.29, 'One more screen: the second step passes. Now b runs from 0 to 1 and makes the square grow.'],
      [0.49, 'The track ends here, so the stage scrolls away with it and the next screen arrives.'],
      [0.68, 'Scrolling up plays everything backwards.'],
    ],
    setup: function (stage, G) {
      var next = G.page({ screens: [G.screen('violet', G.h('div', { class: 'm-note tr-name', text: 'Next screen' }))] });
      var cells = ['The stage’s own place', 'Step 1, empty', 'Step 2, empty'].map(function (name, i) {
        return G.h('div', { class: 'tr-cell', vars: { i: i } }, G.h('div', { class: 'm-note tr-name', text: name }));
      });
      var column = G.h('div', 'tr-column', G.h('div', 'tr-bracket', G.h('div', { class: 'm-note', text: 'Track' })), cells[0], cells[1], cells[2]);
      var held = G.h('div', 'tr-held', picture(), G.h('div', { class: 'm-note tr-name', text: 'Stage' }), G.h('div', 'tr-dim'));
      next.el.append(column, held, G.h('div', 'tr-edge'));

      var rows = ['t', 'a', 'b'].map(function (k) {
        var value = G.value('');
        return { k: k, value: value, el: G.h('div', 'tr-row tr-row--' + k, value, G.h('div', 'tr-bar', G.h('i'))) };
      });
      var panel = G.h('div', 'tr-panel', rows[0].el, rows[1].el, rows[2].el);
      var wheel = G.input('wheel');
      stage.append(next.el, panel, wheel);

      return function (t) {
        var pos = G.move(t, 0.09, 0.2) + G.move(t, 0.29, 0.4) + G.move(t, 0.49, 0.6)
          - G.move(t, 0.68, 0.76) - G.move(t, 0.78, 0.86) - G.move(t, 0.88, 0.96);
        var v = ab(pos);
        v.t = pos;
        next.at(pos - 3); // the screen after the track's three
        G.vars(stage, { pos: pos, a: v.a, b: v.b, leave: G.clamp(pos - 2) });
        rows.forEach(function (r) { r.value.textContent = '--track-' + r.k + ': ' + v[r.k].toFixed(2); });
        var on = [0.09, 0.29, 0.49, 0.68, 0.78, 0.88].reduce(function (m, at) { return Math.max(m, G.pulse(t, at + 0.01, 0.03)); }, 0);
        G.vars(wheel, { on: on, dir: t < 0.65 ? 1 : -1 });
      };
    },
  });

  /* Modes: one wheel, two tracks with the same picture. Step plays a whole stop per gesture; scrub follows each notch. */
  G.demo('modes', {
    duration: 12000,
    rest: 0.26,
    steps: [
      [0, 'Two tracks with the same picture and the same wheel. On the left the track is three sections, on the right it is one tall section. The lines at the bottom draw how far each has come.'],
      [0.07, 'Three notches of the wheel. Step starts on the first, plays the whole way to the next stop and takes no input until it is there. Scrub moves a little with every notch.'],
      [0.18, 'The wheel rests. Step stands on stop 1. Scrub stands halfway, exactly where the wheel left it.'],
      [0.31, 'Three more notches. Step plays on to stop 2, its last. Scrub only now reaches stop 1.'],
      [0.55, 'The wheel turns up, and both go back the way they came.'],
    ],
    setup: function (stage, G) {
      var GAP = 0.036, NOTCH = 1 / 6; // three notches fall into one move of step; a notch is a sixth of a screen
      var bursts = [[0.07, 1], [0.31, 1], [0.55, -1], [0.79, -1]]; // when, and which way
      var out = function (x) { return 1 - Math.pow(1 - x, 3); }; // the short ease a tall section follows the wheel with
      function whole(t) { return bursts.reduce(function (sum, b) { return sum + b[1] * G.move(t, b[0], b[0] + 0.11); }, 0); }
      function bits(t) {
        return bursts.reduce(function (sum, b) {
          for (var n = 0; n < 3; n++) sum += b[1] * NOTCH * out(G.seg(t, b[0] + n * GAP, b[0] + n * GAP + 0.028));
          return sum;
        }, 0);
      }
      /* the position over the loop as a line: down is further into the track, faint where it is still to come */
      function trace(at) {
        var pts = [];
        for (var i = 0; i <= 300; i++) pts.push((i / 3).toFixed(2) + ',' + (at(i / 300) * 50).toFixed(2));
        function line(cls) { return G.svg('polyline', { points: pts.join(' '), class: cls }); }
        function plot(cls, line) { return G.svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: cls, 'aria-hidden': 'true' }, line); }
        return G.h('div', 'tr-trace', G.h('i'), G.h('i'), G.h('i'), plot('tr-all', line('tr-line')), plot('tr-sofar', line('tr-line')), G.h('b'));
      }
      function half(name, sections, at) {
        var column = G.h('div', 'tr-map tr-map--' + name);
        for (var i = 0; i < sections; i++) column.append(G.h('i'));
        column.append(G.h('b', 'm-c-lime'));
        var value = G.value('');
        var el = G.h('div', 'tr-half tr-half--' + name,
          G.h('div', { class: 'tr-title', text: name === 'step' ? 'Step' : 'Scrub' }),
          G.h('div', 'tr-view', picture()), column, value,
          G.h('div', { class: 'm-note tr-kind', text: name === 'step' ? 'three sections' : 'one tall section' }), trace(at));
        return { el: el, value: value, at: at };
      }
      var step = half('step', 3, whole), scrub = half('scrub', 1, bits), wheel = G.input('wheel');
      stage.append(step.el, scrub.el, G.h('div', 'tr-divide'), wheel);

      function set(h, t) {
        var pos = h.at(t), v = ab(pos);
        G.vars(h.el, { t: t, pos: pos, a: v.a, b: v.b });
        h.value.textContent = '--track-t: ' + Math.abs(pos).toFixed(2);
      }
      return function (t) {
        var on = 0;
        bursts.forEach(function (b) { for (var n = 0; n < 3; n++) on = Math.max(on, G.pulse(t, b[0] + n * GAP + 0.006, 0.016)); });
        set(step, t);
        set(scrub, t);
        G.vars(wheel, { on: on, dir: t < 0.5 ? 1 : -1 });
        G.vars(stage, { trace: Math.min(G.seg(t, 0, 0.02), 1 - G.seg(t, 0.93, 0.99)) }); // the drawn line fades, so the loop closes
      };
    },
  });

  /* Window: a box closes round a full-screen picture that keeps its size; beside it the same picture scaled, which shrinks. */
  G.demo('window', {
    duration: 9000,
    rest: 0.45,
    steps: [
      [0, 'A picture fills the whole screen: a giant word and a screenshot.'],
      [0.1, 'The window closes. Its box goes from the whole screen to a smaller one while the value below runs from 0 to 1.'],
      [0.32, 'The word and the screenshot are as large as before and in the same place. The box crops them; the faint rest is hidden on a real page.'],
      [0.48, 'Compare the small picture on the right. It is scaled, so everything in it shrinks.'],
      [0.68, 'Back to 0, and the window opens again.'],
    ],
    setup: function (stage, G) {
      function pic() { return G.screen('blue', G.word('Window'), G.shot()); }
      var full = G.h('div', 'tr-full', G.h('div', 'tr-ghost', pic()), G.h('div', 'tr-clip', pic()), G.h('div', 'tr-box'));
      var small = G.h('div', 'tr-small', G.h('div', 'tr-scaled', pic()));
      var value = G.value('');
      var wheel = G.input('wheel');
      stage.append(full, small, value, G.h('div', 'tr-k', G.h('i')), wheel,
        G.h('div', { class: 'm-note tr-l1', text: 'Window: the picture is cropped' }),
        G.h('div', { class: 'm-note tr-l2', text: 'Scale: it shrinks' }));
      return function (t) {
        var k = G.move(t, 0.1, 0.3) - G.move(t, 0.68, 0.88);
        G.vars(stage, { k: k });
        value.textContent = '--win-k: ' + k.toFixed(2);
        G.vars(wheel, { on: Math.max(G.pulse(t, 0.11, 0.035), G.pulse(t, 0.69, 0.035)), dir: t < 0.5 ? 1 : -1 });
      };
    },
  });
})(window.Guide);
