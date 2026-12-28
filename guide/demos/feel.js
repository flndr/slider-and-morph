/* How the Slider feels: the nudge at the ends, a hard flick that arrives sooner, a page that follows the finger. */
(function (G) {
  'use strict';

  /* Nudge: at the last (then the first) screen another push bumps the contents; the screen's own box, and its edges, stay put. */
  G.demo('nudge', {
    duration: 11000,
    rest: 0.142,
    steps: [
      [0, 'This is the last screen. Below it the page ends.'],
      [0.1, 'Push on down and the words give a short bump. The screen itself stays in place.'],
      [0.23, 'The wheel is still turning, and nothing more happens: one bump per gesture.'],
      [0.42, 'One gesture up, and you are on the first screen.'],
      [0.6, 'Push up here and the words bump the other way.'],
    ],
    setup: function (stage, G) {
      // the dashed box is where the contents rest
      function screen(colour, n) {
        var words = G.h('div', 'nd-words', G.word(n), G.lines(2));
        var el = G.screen(colour, G.h('div', 'nd-rest'), words);
        return { el: el, words: words, rest: el.firstChild };
      }
      var first = screen('orange', '1'), last = screen('cyan', '2');
      var p = G.page({ screens: [first.el, last.el] });
      G.vars(p.el, { vx: 0.08, vy: 0.24, vw: 0.52, vh: 0.52 });
      var under = G.h('div', 'nd-end nd-end--under', G.note('The page ends here'));
      var over = G.h('div', 'nd-end nd-end--over', G.note('The page starts here'));
      var which = G.value('"bottom"');
      var mark = G.h('div', 'nd-mark', G.value('data-slider-edge'), which);
      var wheel = G.input('wheel');
      stage.append(p.el, under, over, mark, wheel);
      var out = G.bezier(0.2, 0.7, 0.2, 1), LEN = 0.12;
      // the demo's keyframes: out by 35 % of the time, back by the end, each part eased on its own
      function bump(t, at) { var k = G.seg(t, at, at + LEN); return k < 0.35 ? out(k / 0.35) : 1 - out((k - 0.35) / 0.65); }
      return function (t) {
        var up = G.move(t, 0.42, 0.5), down = G.move(t, 0.84, 0.92);
        var pos = 1 - up + down;
        p.at(pos);
        var a = bump(t, 0.1), b = bump(t, 0.6);
        G.vars(last.words, { y: -a });
        G.vars(first.words, { y: b });
        G.css(last.rest, { opacity: t >= 0.1 && t < 0.1 + LEN ? 1 : 0 });
        G.css(first.rest, { opacity: t >= 0.6 && t < 0.6 + LEN ? 1 : 0 });
        G.css(under, { opacity: G.clamp((pos - 0.9) * 10) });
        G.css(over, { opacity: G.clamp((0.1 - pos) * 10) });
        // the mark is on for 400 ms, the bump takes 420
        var onA = t >= 0.1 && t < 0.1 + LEN * 0.95, onB = t >= 0.6 && t < 0.6 + LEN * 0.95;
        G.css(mark, { opacity: onA || onB ? 1 : 0 });
        which.textContent = onB ? '"top"' : '"bottom"';
        // one long gesture: the wheel never rests, or a new gesture would begin
        var tail = t > 0.1 && t < 0.37 ? (0.75 + 0.25 * Math.cos((t - 0.1) / 0.045 * 2 * Math.PI)) * (1 - 0.4 * G.seg(t, 0.1, 0.34)) * (1 - G.seg(t, 0.34, 0.37)) : 0;
        var on = Math.max(G.pulse(t, 0.1, 0.03), tail, G.pulse(t, 0.42, 0.03), G.pulse(t, 0.6, 0.03), G.pulse(t, 0.84, 0.03));
        G.vars(wheel, { on: on, dir: t > 0.37 && t < 0.75 ? -1 : 1 });
      };
    },
  });

  /* Fast: the same move twice, started together, in slow motion; the way back by a key, where both take the full time. */
  G.demo('fast', {
    duration: 12000,
    rest: 0.185,
    steps: [
      [0, 'Two copies of the same page. The left one gets a gentle push, the right one a hard flick.'],
      [0.08, 'Both start at once. For the first 60 ms the strength of the push is measured.'],
      [0.104, 'Now the time is set. The harder the push, the sooner the page arrives.'],
      [0.36, 'The hard flick arrived in about half the time.'],
      [0.53, 'A key has no strength, so both take the full time.'],
    ],
    setup: function (stage, G) {
      var FULL = 700, HARD = 315, MS = 0.28 / FULL; // fast: 0.55, as in the demo; MS: one real millisecond in t
      function lane(side, name, strength, dur) {
        var p = G.page({ colours: ['violet', 'lime'] });
        G.vars(p.el, { vx: 0, vy: 0, vw: 1, vh: 1 });
        p.screens.forEach(function (s, i) { s.append(G.word(String(i + 1))); });
        var wheel = G.input('wheel'), key = G.input('key', '↑'), force = G.h('div', 'fa-force', G.h('i'), G.note('Push')), time = G.h('div', 'fa-time', G.h('i'), G.h('b', null, G.value('60 ms')));
        var ms = G.value(dur + ' ms'), label = G.note(name);
        var el = G.h('div', 'fa-lane fa-lane--' + side, G.h('div', 'fa-win', p.el), force, wheel, key, time, G.h('div', 'fa-foot', label, ms));
        stage.append(el);
        // progress after `ms` real milliseconds: full pace for 60 ms, then the shortened one, without a jump
        function progress(at, d) { return G.clamp(at <= 60 ? at / FULL : 60 / FULL + (at - 60) / d); }
        return function (t) {
          var there = (t - 0.08) / MS, back = (t - 0.53) / MS;
          var byKey = back >= 0, at = byKey ? back : there, d = byKey ? FULL : dur;
          var k = progress(at, d);
          p.at(byKey ? 1 - G.ease(k) : G.ease(k));
          var arrive = d === FULL ? FULL : 60 + d * (1 - 60 / FULL);
          var fade = 1 - G.seg(t, byKey ? 0.9 : 0.47, byKey ? 0.95 : 0.51);
          G.vars(time, { k: G.clamp(Math.min(at, arrive) / FULL) });
          G.css(time.firstChild, { opacity: fade });
          G.vars(force, { k: byKey ? 0 : strength * G.clamp(there / 60) });
          G.css(force, { opacity: 1 - G.seg(t, 0.47, 0.51) + G.seg(t, 0.92, 0.95) });
          ms.textContent = (byKey ? FULL : dur) + ' ms';
          G.css(ms, { opacity: at >= (byKey ? 0 : 60) ? fade : 0 });
          G.vars(wheel, { on: G.pulse(t, 0.09, 0.035) * (0.55 + 0.45 * strength), dir: 0.6 + strength });
          G.vars(key, { on: G.pulse(t, 0.535, 0.035) });
          var keyIn = G.seg(t, 0.47, 0.5) - G.seg(t, 0.92, 0.95);
          label.textContent = keyIn > 0.5 ? 'Key' : name;
          G.css(time.lastChild, { opacity: 1 - keyIn });
          G.css(wheel, { visibility: keyIn > 0.5 ? 'hidden' : 'visible' });
          G.css(key, { visibility: keyIn > 0.5 ? 'visible' : 'hidden' });
        };
      }
      var a = lane('a', 'Gentle push', 0.17, FULL), b = lane('b', 'Hard flick', 1, HARD);
      return function (t) { a(t); b(t); };
    },
  });

  /* Drag: four grabs. Let go early (back), past the quarter (on), past the end (rubber band), and down again (on, the other way). */
  G.demo('drag', {
    duration: 14000,
    rest: 0.345,
    steps: [
      [0, 'A finger grabs the page, and the page follows it exactly.'],
      [0.15, 'Let go gently before the next screen reaches the quarter line, and the page goes back.'],
      [0.24, 'Pull the next screen past the line, let go, and the page goes on by itself.'],
      [0.53, 'This is the last screen. It gives only a third of the pull, like a rubber band, and springs back.'],
      [0.75, 'Down works the same way, back to the first screen.'],
    ],
    setup: function (stage, G) {
      var VY = 0.14, VH = 0.72;
      var p = G.page({ screens: [G.screen('lime', G.word('1')), G.screen('violet', G.word('2'))] });
      G.vars(p.el, { vx: 0.12, vy: VY, vw: 0.52, vh: VH });
      var line = G.h('div', 'dr-line', G.note('A quarter')), end = G.h('div', 'dr-end', G.note('Stretched'));
      var trail = G.h('div', 'dr-trail'), finger = G.pointer('touch'), say = G.note('Let go');
      say.classList.add('dr-say');
      stage.append(p.el, line, end, trail, finger, say);
      var spring = G.bezier(0.2, 0.7, 0.2, 1), soft = G.bezier(0.4, 0, 0.6, 1);
      // each grab: finger down at a, pulled until b, let go at c, page at rest at d; y0 where it lands, pull in window heights
      var GRABS = [
        { a: 0.05, b: 0.12, c: 0.15, d: 0.18, y0: 0.68, pull: 0.16, from: 0, to: 0 },
        { a: 0.24, b: 0.36, c: 0.4, d: 0.46, y0: 0.78, pull: 0.42, from: 0, to: 1 },
        { a: 0.53, b: 0.61, c: 0.66, d: 0.7, y0: 0.72, pull: 0.42, from: 1, to: 1, end: true },
        { a: 0.75, b: 0.84, c: 0.87, d: 0.93, y0: 0.3, pull: -0.42, from: 1, to: 0 },
      ];
      return function (t) {
        var g = GRABS[0], i;
        for (i = 0; i < 4; i++) if (t >= GRABS[i].a - 0.03) g = GRABS[i];
        var pulled = g.pull * soft(G.seg(t, g.a, g.b)); // the finger, 1:1
        var moved = g.end ? Math.min(pulled / 3, 0.15) : pulled; // the page: at the end a third of it, 15 % at most
        var let_ = g.end ? spring(G.seg(t, g.c, g.d)) : G.move(t, g.c, g.d);
        p.at(G.lerp(g.from + moved, g.to, let_));
        var here = G.seg(t, g.a - 0.03, g.a) - G.seg(t, g.c, g.c + 0.03), held = t >= g.a && t < g.c;
        var y = VY + VH * (g.y0 - pulled);
        G.vars(finger, { x: 0.52, y: y, on: held ? 1 : 0 });
        G.css(finger, { opacity: here });
        G.vars(trail, { y: VY + VH * Math.min(g.y0, g.y0 - pulled), h: VH * Math.abs(pulled) });
        G.css(trail, { opacity: held ? 1 : 0 });
        G.vars(say, { y: y });
        G.css(say, { opacity: G.seg(t, g.c, g.c + 0.005) - G.seg(t, g.c + 0.05, g.c + 0.07) });
        // the line lies where the next screen's edge is after a quarter
        G.vars(line, { y: VY + VH * (t > 0.7 && t < 0.965 ? 0.25 : 0.75) });
        G.css(line, { opacity: 1 - G.seg(t, 0.46, 0.49) + G.seg(t, 0.72, 0.75) - G.seg(t, 0.93, 0.96) + G.seg(t, 0.97, 0.995) });
        G.css(end, { opacity: g.end ? G.seg(t, g.a + 0.03, g.a + 0.05) - G.seg(t, g.c, g.c + 0.02) : 0 });
      };
    },
  });
})(window.Guide);
