/* The Slider itself: one gesture, one screen; slides; a tall section; a flick and its tail; the progress values. */
(function (G) {
  'use strict';

  /* Slider: a column of screens behind the browser window; each wheel notch moves exactly one, input during a move does nothing. */
  G.demo('slider', {
    duration: 9000,
    rest: 0.125,
    steps: [
      [0, 'The page is a column of screens. The frame is the browser window; what is outside it is dimmed.'],
      [0.08, 'One notch of the wheel moves exactly one screen. A second notch during the move does nothing.'],
      [0.3, 'The next gesture moves one more.'],
      [0.55, 'Up is the same: one gesture, one screen back.'],
    ],
    setup: function (stage, G) {
      var p = G.page({ screens: ['lime', 'cyan', 'violet'].map(function (c, i) { return G.screen(c, G.word(String(i + 1))); }) });
      var wheel = G.input('wheel');
      stage.append(p.el, wheel);
      return function (t) {
        p.at(G.move(t, 0.08, 0.17) + G.move(t, 0.3, 0.39) - G.move(t, 0.55, 0.64) - G.move(t, 0.76, 0.85));
        var on = Math.max(G.pulse(t, 0.08, 0.03), G.pulse(t, 0.125, 0.025) * 0.7, G.pulse(t, 0.3, 0.03), G.pulse(t, 0.55, 0.03), G.pulse(t, 0.76, 0.03));
        G.vars(wheel, { on: on, dir: t < 0.5 ? 1 : -1 });
      };
    },
  });

  /* Slides: a column of sections, one of which is a row; sideways input moves the row by one slide, vertical input the column. */
  G.demo('slides', {
    duration: 13000,
    rest: 0.225,
    steps: [
      [0, 'Section 2 is a row of slides: 2a, 2b, 2c. The wheel moves the column of sections as usual.'],
      [0.18, 'In section 2, Shift and the wheel move the row by exactly one slide. A sideways flick does the same.'],
      [0.3, 'So does an arrow key.'],
      [0.42, 'A vertical gesture goes on to section 3, whichever slide is showing. Coming back, slide 2c is still there.'],
      [0.66, 'The pager buttons move one slide at a time too.'],
    ],
    setup: function (stage, G) {
      function slide(c, name, i) { return G.vars(G.screen(c, G.word(name)), { i: i }); }
      var row = G.h('div', 'sl-row', slide('violet', '2a', 0), slide('pink', '2b', 1), slide('orange', '2c', 2));
      var prev = G.h('i', { text: '←' }), next = G.h('i', { text: '→' });
      var section = G.h('div', 'sl-section', row, G.h('div', 'sl-pager', prev, next));
      var p = G.page({ screens: [G.screen('lime', G.word('1')), section, G.screen('cyan', G.word('3'))] });
      G.vars(p.el, { vx: 0.33, vw: 0.34, vy: 0.33, vh: 0.34 });
      var wheel = G.input('wheel'), shift = G.h('div', { class: 'sl-shift', text: 'Shift' }), key = G.input('key', '→'), cursor = G.pointer('cursor');
      stage.append(p.el, wheel, shift, key, cursor);
      return function (t) {
        p.at(G.move(t, 0.07, 0.13) + G.move(t, 0.42, 0.48) - G.move(t, 0.54, 0.6) - G.move(t, 0.9, 0.96));
        var x = G.move(t, 0.18, 0.24) + G.move(t, 0.3, 0.36) - G.move(t, 0.68, 0.74) - G.move(t, 0.78, 0.84);
        G.vars(row, { x: x });
        prev.style.opacity = G.lerp(0.35, 1, G.clamp(x)); // greyed at the ends, as aria-disabled marks it
        next.style.opacity = G.lerp(0.35, 1, G.clamp(2 - x));
        var side = G.pulse(t, 0.18, 0.025);
        G.vars(shift, { on: G.clamp(side * 2) });
        G.vars(wheel, { on: Math.max(G.pulse(t, 0.07, 0.025), side, G.pulse(t, 0.42, 0.025), G.pulse(t, 0.54, 0.025), G.pulse(t, 0.9, 0.025)), dir: t < 0.5 ? 1 : -1 });
        G.vars(key, { on: G.pulse(t, 0.3, 0.025) });
        // the cursor comes in from the right for the pager, clicks twice, leaves
        var come = G.move(t, 0.61, 0.67), go = G.move(t, 0.82, 0.88);
        G.vars(cursor, { x: G.lerp(0.75, 0.574, come) + 0.176 * go, y: G.lerp(0.8, 0.622, come) + 0.178 * go, on: Math.max(G.pulse(t, 0.68, 0.02), G.pulse(t, 0.78, 0.02)) });
        cursor.style.opacity = G.seg(t, 0.61, 0.63) * (1 - G.seg(t, 0.86, 0.88));
      };
    },
  });

  /* Tall section: inside it the page follows each notch a little (exponential ease, src/index.ts innerTo); at its edge one notch is one move. */
  G.demo('tall', {
    duration: 12000,
    rest: 0.435,
    steps: [
      [0, 'Section 2 is taller than the browser window.'],
      [0.08, 'Inside it the wheel scrolls as on any page: every notch a little further. The line on the right is the scroll position.'],
      [0.3, 'Its bottom edge is reached and scrolling stops there.'],
      [0.4, 'After a short pause, the next gesture moves on to section 3 in one go.'],
      [0.56, 'One gesture back up lands at the bottom of section 2. From there you scroll up through it again.'],
    ],
    setup: function (stage, G) {
      var TALL = 2.25, ROOM = TALL - 1; // the section's height and the way to scroll inside it, in screens
      var down = [0.08, 0.12, 0.16, 0.2, 0.24], up = [0.72, 0.76, 0.8, 0.84, 0.88];
      function follow(t, at) { return t <= at ? 0 : 1 - Math.exp(-(t - at) / 0.011); }
      function inside(t) {
        var y = 0;
        down.forEach(function (a) { y += follow(t, a); });
        up.forEach(function (a) { y -= follow(t, a); });
        return y / down.length * ROOM;
      }
      function pos(t) { return inside(t) + G.move(t, 0.4, 0.47) - G.move(t, 0.56, 0.63); }

      var p = G.page({ screens: [G.screen('lime', G.word('1')), G.screen('cyan', G.word('2'), G.lines(4), G.lines(4), G.lines(4)), G.screen('violet', G.word('3'))] });
      G.vars(p.el, { vx: 0.07, vw: 0.4, vy: 0.3, vh: 0.36 });
      [-1, 0, TALL].forEach(function (top, i) { G.vars(p.screens[i], { top: top }); });
      G.vars(p.screens[1], { tall: TALL });

      // the scroll position over the loop, drawn as far as t has come; the two moves are thicker
      var W = 100, H = 100, END = ROOM + 1;
      function path(a, b) {
        var d = '';
        for (var t = a; t <= b + 1e-6; t += 0.002) d += (d ? 'L' : 'M') + (t * W).toFixed(2) + ' ' + (pos(t) / END * H).toFixed(2);
        return d;
      }
      var lines = G.svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
        G.svg('path', { d: path(0, 1), class: 'ta-line' }),
        G.svg('path', { d: path(0.4, 0.47), class: 'ta-move' }),
        G.svg('path', { d: path(0.56, 0.63), class: 'ta-move' }));
      var dot = G.h('i', 'ta-dot');
      var chart = G.h('div', { class: 'ta-chart', vars: { edge: ROOM / END } }, G.h('div', 'ta-band'), lines, dot);
      var wheel = G.input('wheel');
      stage.append(p.el, chart, G.h('div', 'ta-in', G.note('inside section 2')), G.h('div', 'ta-out', G.note('section 3')), wheel);
      return function (t) {
        var y = pos(t), on = 0;
        G.vars(p.page, { y: y });
        lines.style.clipPath = 'inset(-5% ' + (100 - t * 100) + '% -5% -5%)';
        G.vars(dot, { x: t, y: y / END });
        lines.style.opacity = 1 - G.seg(t, 0.95, 0.985); // the line ends at the right and begins again at the left
        dot.style.opacity = Math.min(1 - G.seg(t, 0.95, 0.985), G.seg(t, 0, 0.02));
        down.concat(up).forEach(function (a) { on = Math.max(on, G.pulse(t, a, 0.018)); });
        on = Math.max(on, G.pulse(t, 0.4, 0.025), G.pulse(t, 0.56, 0.025));
        G.vars(wheel, { on: on, dir: t < 0.5 ? 1 : -1 });
      };
    },
  });

  /* Flick and tail: two trackpad flicks as wheel deltas over time, about 3.5 times slower than life; only the first delta of each moves the page. */
  G.demo('tail', {
    duration: 11000,
    rest: 0.575,
    steps: [
      [0, 'A flick on a trackpad sends a whole burst of scroll signals. Each bar is one of them, its height is its strength. Slowed down here.'],
      [0.08, 'The first bar moves the page one screen.'],
      [0.14, 'The fingers are off the pad, yet signals keep coming, weaker and weaker. This tail moves nothing.'],
      [0.4675, 'The fading signal jumps back up to about twice what it had faded to. That is a second flick: one more screen.'],
      [0.7, 'Its tail is ignored as well. Two flicks, two screens.'],
    ],
    setup: function (stage, G) {
      // ms of real time → t. Checked against WheelTracker (src/input.ts): these deltas give intent at 0 and at SECOND, nowhere else.
      var SPAN = 2600, STEP = 30, FLICK = 1260, SECOND = 1290, MOVE = 700, RISE = 120;
      function at(ms) { return 0.08 + ms / SPAN * 0.78; }
      function flick(ms) { return ms < 0 ? 0 : ms < RISE ? 0.3 + 0.7 * ms / RISE : Math.exp(-(ms - RISE) / 560); }
      var bars = G.svg('svg', { viewBox: '0 0 ' + SPAN + ' 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      for (var ms = 0; ms < SPAN; ms += STEP) {
        var k = ms < FLICK ? flick(ms) : Math.max(flick(ms), flick(ms - FLICK));
        var hit = ms === 0 || ms === SECOND;
        bars.append(G.svg('line', { x1: ms + STEP / 2, x2: ms + STEP / 2, y1: 100, y2: 100 - k * 100, class: hit ? 'tl-hit' : 'tl-bar' }));
      }
      function span(cls, a, b, text) { return G.h('div', { class: cls, vars: { a: a / SPAN, b: b / SPAN } }, G.note(text)); }
      var lane = G.h('div', 'tl-lane', span('tl-move', 0, MOVE, '1 → 2'), span('tl-tail', MOVE, SECOND, 'ignored'), span('tl-move', SECOND, SECOND + MOVE, '2 → 3'), span('tl-tail', SECOND + MOVE, SPAN, 'ignored'));
      var head = G.h('i', 'tl-head');
      var chart = G.h('div', 'tl-chart', bars, head);
      var fingers = G.h('div', 'tl-fingers', G.h('i'), G.h('i'));
      var pad = G.h('div', 'tl-pad', fingers);
      var onPad = G.note('fingers on the trackpad'), offPad = G.note('fingers off, signals still coming');
      var p = G.page({ screens: ['lime', 'cyan', 'violet'].map(function (c, i) { return G.screen(c, G.word(String(i + 1))); }) });
      G.vars(p.el, { vx: 0.72, vw: 0.23, vy: 0.36, vh: 0.28 });
      var all = G.h('div', 'tl-all', p.el, G.h('div', 'tl-title', G.note('scroll signals over time')), chart, lane, pad, G.h('div', 'tl-say', onPad, offPad));
      stage.append(all);
      return function (t) {
        // the end fades out and the start fades in: a page going back by itself would be a lie
        var again = t > 0.96, u = again ? 0 : t;
        all.style.opacity = again ? G.seg(t, 0.965, 0.995) : 1 - G.seg(t, 0.925, 0.955);
        var now = G.clamp((u - 0.08) / 0.78);
        p.at(G.move(u, at(0), at(MOVE)) + G.move(u, at(SECOND), at(SECOND + MOVE)));
        bars.style.clipPath = lane.style.clipPath = 'inset(0 ' + (100 - now * 100) + '% 0 0)';
        G.vars(head, { x: now });
        head.style.opacity = u > 0.08 && now < 1 ? 1 : 0;
        // the fingers touch, swipe up while the signals rise, lift
        var second = u > 0.3, from = at(second ? FLICK : 0), to = from + 0.05;
        var touch = second ? G.seg(u, from - 0.04, from - 0.025) * (1 - G.seg(u, to, to + 0.02)) : 1 - G.seg(u, to, to + 0.02);
        G.vars(fingers, { y: G.seg(u, from, to) });
        fingers.style.opacity = touch;
        onPad.style.opacity = touch > 0.5 ? 1 : 0; // one label at a time
        offPad.style.opacity = u < 0.1 || now >= 1 || touch > 0.5 ? 0 : 1;
      };
    },
  });

  /* Progress values: each screen's --slider-p slides along a scale beside it (it is the screen's position), and its word fades by it. */
  G.demo('progress', {
    duration: 10000,
    rest: 0.262,
    steps: [
      [0, 'Every screen carries a number for where it is: 0 in place, -1 one screen below, 1 one screen above.'],
      [0.12, 'While the page moves, the numbers are written anew in every frame.'],
      [0.2, 'A line of CSS can use them. Here each word is only as solid as its screen is close to 0.'],
      [0.4, 'The next screen is in place: its number is 0 and its word is solid.'],
      [0.58, 'Back up, the same numbers run the other way.'],
    ],
    setup: function (stage, G) {
      var names = ['A', 'B', 'C', 'D'], colours = ['lime', 'violet', 'orange', 'cyan'];
      var words = names.map(function (n) { return G.word(n); });
      var p = G.page({ screens: colours.map(function (c, i) { return G.screen(c, words[i]); }) });
      G.vars(p.el, { vx: 0.07, vw: 0.42, vy: 0.34, vh: 0.32 });
      var tags = colours.map(function (c) { return G.h('div', 'pr-tag m-c-' + c); });
      var scale = G.h('div', 'pr-scale', G.h('i', { vars: { p: 1 } }), G.h('i', { vars: { p: 0 } }), G.h('i', { vars: { p: -1 } }));
      tags.forEach(function (tag) { scale.append(tag); });
      var wheel = G.input('wheel');
      stage.append(p.el, scale, G.h('div', 'pr-name', G.value('--slider-p')), G.h('div', 'pr-code', G.note('each word:'), G.value('opacity:'), G.value('1 - |p|')), wheel);
      return function (t) {
        var pos = 1 + G.move(t, 0.12, 0.4) - G.move(t, 0.58, 0.86);
        p.at(pos);
        tags.forEach(function (tag, i) {
          var v = pos - i;
          G.vars(tag, { p: v });
          tag.textContent = v.toFixed(2).replace('-0.00', '0.00');
          words[i].style.opacity = G.clamp(1 - Math.abs(v)); // calc(1 - var(--slider-d))
        });
        G.vars(wheel, { on: Math.max(G.pulse(t, 0.12, 0.03), G.pulse(t, 0.58, 0.03)), dir: t < 0.5 ? 1 : -1 });
      };
    },
  });
})(window.Guide);
