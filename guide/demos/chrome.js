/* The demo chrome: five section indicators on the same page with the same moves, and the three ways a header finds its colours. */
(function (G) {
  'use strict';

  /* ---- the page all five indicators share: four screens, the third 1.8 windows tall ---- */
  var SCREENS = [
    { name: 'Hello', colour: 'lime', from: 0, tall: 1 },
    { name: 'Projects', colour: 'violet', from: 1, tall: 1, slides: 3 },
    { name: 'Experience', colour: 'orange', from: 2, tall: 1.8 },
    { name: 'Contact', colour: 'blue', from: 3.8, tall: 1 },
  ];
  var N = SCREENS.length, MAX = 3.8, LENGTH = 4.8, DURATION = 12000;
  /* the shared clock: [start, end] of each move, then the pointer */
  var T = { one: [0.06, 0.125], two: [0.2, 0.265], inner: [0.34, 0.43], three: [0.5, 0.565], open: 0.67, click: 0.8, back: [0.8, 0.87], close: 0.92 };
  var soft = G.bezier(0.2, 0.7, 0.2, 1);
  function two(i) { return '0' + (i + 1); }
  function sec(s) { return s * 1000 / DURATION; }

  /* how far down the page, in windows */
  function scroll(t) {
    return G.move(t, T.one[0], T.one[1]) + G.move(t, T.two[0], T.two[1]) + 0.8 * G.seg(t, T.inner[0], T.inner[1])
      + G.move(t, T.three[0], T.three[1]) - MAX * G.move(t, T.back[0], T.back[1]);
  }
  /* the current screen changes as a move starts (mark() in src/index.ts) */
  function current(t) { return t >= T.back[0] ? 0 : t >= T.three[0] ? 3 : t >= T.two[0] ? 2 : t >= T.one[0] ? 1 : 0; }
  /* --slider-p: -1 one window below, 0 in place (all through a tall screen), 1 above */
  function place(i, y) { var a = SCREENS[i].from, b = a + SCREENS[i].tall - 1; return y < a ? y - a : y > b ? y - b : 0; }
  /* 1 white, 0 black: the text colour of the screen under a height of the window, fading over 0.2 s (a mean of the last 0.2 s) */
  function ink(t, height) {
    var sum = 0;
    for (var j = 0; j < 8; j++) {
      var at = scroll(Math.max(0, t - sec(0.2) * j / 7)) + height, i = N - 1;
      while (i > 0 && at < SCREENS[i].from) i--;
      sum += i % 2; // violet and blue carry white text
    }
    return sum / 8;
  }

  /* One indicator drawing. build(nav, items) adds what only this one has and may return its own draw(state);
     mark and hello are where the pointer goes, in fractions of the stage; middle is the height its colour is read at. */
  function indicator(name, o) {
    G.demo(name, {
      duration: DURATION,
      rest: o.rest,
      steps: o.steps,
      setup: function (stage, G) {
        var p = G.page({ screens: SCREENS.map(function (s) {
          var el = G.screen(s.colour, G.word(s.name));
          if (s.slides) el.append(G.h('div', 'c-ticks', G.h('i'), G.h('i'), G.h('i')));
          if (s.tall > 1) el.append(G.note('A long screen: 1.8 windows tall'), G.lines(3), G.lines(4));
          return G.vars(el, { from: s.from, tall: s.tall });
        }) });
        // the last screen's giant word runs under the indicator; a blurred copy takes over where the open menu lies. The real
        // page blurs with a backdrop-filter; a copy looks the same here and is drawn in every browser
        p.screens[3].textContent = '';
        p.screens[3].append(G.h('div', 'c-under c-sharp', G.word('Contact')), G.h('div', 'c-under c-soft', G.word('Contact')));
        var list = G.h('ol'), items = SCREENS.map(function (s, i) {
          var it = { mark: G.h('span', 'c-mark'), name: G.h('span', { class: 'c-name', text: s.name }), num: G.h('span', { class: 'c-num', text: two(i) }) };
          it.li = G.h('li', { vars: { h: s.tall } }, it.name, it.num, it.mark);
          list.append(it.li);
          return it;
        });
        var nav = G.h('div', 'c-ind', list);
        var own = o.build && o.build(nav, items, G);
        p.el.append(nav);
        var wheel = G.input('wheel'), cursor = G.pointer('cursor');
        stage.append(p.el, wheel, cursor);
        return function (t) {
          var y = scroll(t), cur = current(t);
          var open = soft(G.seg(t, T.open, T.open + sec(0.2))) * (1 - G.seg(t, T.close + sec(0.25), T.close + sec(0.45)));
          var blurred = soft(G.seg(t, T.open, T.open + sec(0.4))) * (1 - soft(G.seg(t, T.close + sec(0.25), T.close + sec(0.65))));
          p.at(y);
          G.vars(nav, { ink: ink(t, open > 0.5 && o.openMiddle ? o.openMiddle : o.middle), open: open, page: y / MAX });
          G.vars(p.screens[3], { k: blurred });
          items.forEach(function (it, i) {
            var hovered = i === 0 && t >= 0.765 && t < T.close;
            G.vars(it.li, { p: place(i, y), on: i === cur ? 1 : 0, bright: open && (i === cur || hovered) ? 1 : 0.65 });
          });
          if (own) own({ t: t, y: y, current: cur });
          var notches = Math.max(G.pulse(t, T.one[0], 0.022), G.pulse(t, T.two[0], 0.022), G.pulse(t, T.three[0], 0.022));
          for (var n = 0; n < 4; n++) notches = Math.max(notches, G.pulse(t, T.inner[0] + n * 0.025, 0.012));
          G.vars(wheel, { on: notches });
          var go = G.move(t, 0.61, T.open), up = G.move(t, 0.72, 0.775), away = G.move(t, T.close - 0.01, 0.965);
          G.vars(cursor, {
            x: G.lerp(G.lerp(G.lerp(0.42, o.mark[0], go), o.hello[0], up), 0.42, away),
            y: G.lerp(G.lerp(G.lerp(0.8, o.mark[1], go), o.hello[1], up), 0.8, away),
            on: G.pulse(t, T.click, 0.025),
          });
          G.css(cursor, { opacity: G.seg(t, 0.6, 0.62) * (1 - G.seg(t, 0.945, 0.965)) });
        };
      },
    });
  }
  var OPEN = 'With the pointer on it, it opens as a menu: the names appear and the page behind them blurs.';

  /* A, Rail: one segment per screen; a segment fills by its screen's own --slider-p. */
  indicator('rail', {
    rest: 0.155, middle: 0.5, mark: [0.765, 0.69], hello: [0.7, 0.31],
    steps: [
      [0, 'A line with one segment for each screen. The current one is thick, and every screen reached is filled.'],
      [0.06, 'Each move fills the next segment while its screen slides in. Ticks beside Projects stand for its slides.'],
      [0.34, 'Scrolling inside a long screen changes nothing: the segment is already full.'],
      [0.67, OPEN],
      [0.8, 'A click on Hello goes back there, and the segments empty on the way.'],
    ],
    build: function (nav, items, G) {
      items[1].li.append(G.h('span', 'c-subs', G.h('i'), G.h('i'), G.h('i')));
    },
  });

  /* B, Thumb: a block whose place on the track is --slider-page, how far down the page. */
  indicator('thumb', {
    rest: 0.3, middle: 0.5, mark: [0.765, 0.69], hello: [0.68, 0.31],
    steps: [
      [0, 'A thin track with a block on it, like a quiet scrollbar. At the top of the page the block is at the top.'],
      [0.06, 'The block slides down together with the page.'],
      [0.34, 'It also follows the scrolling inside a long screen, a little at a time.'],
      [0.67, OPEN],
      [0.8, 'A click on Hello: the page returns to the top and the block slides with it.'],
    ],
    build: function (nav, items, G) { nav.prepend(G.h('span', 'c-track', G.h('span', 'c-thumb'))); },
  });

  /* E, Minimap: a bar per screen, as long as the screen is, and a frame round the part in view. */
  indicator('minimap', {
    rest: 0.3, middle: 0.5, mark: [0.765, 0.7], hello: [0.68, 0.28],
    steps: [
      [0, 'The page in small: one bar for each screen. The thin frame is the browser window.'],
      [0.06, 'The frame moves over the bars as the window moves over the page. The current bar is solid.'],
      [0.34, 'The long screen has a long bar. While you scroll inside it, the frame travels along that bar.'],
      [0.67, OPEN],
      [0.8, 'A click on Hello: the frame runs back up to the first bar.'],
    ],
    build: function (nav, items, G) {
      var frame = G.h('span', { class: 'c-view', vars: { size: 1 / LENGTH } });
      nav.append(frame);
      var seenAt = [0, T.one[0], T.two[0], T.three[0]];
      return function (s) {
        G.vars(frame, { top: s.y / LENGTH });
        // a bar once visited stays a little darker; they fade back at the very end so that the loop starts afresh
        items.forEach(function (it, i) { G.vars(it.li, { seen: s.t >= seenAt[i] ? (i ? 1 - G.seg(s.t, 0.96, 0.995) : 1) : 0 }); });
      };
    },
  });

  /* G, Counter: the current screen's number and a line that fills by --slider-page. */
  indicator('counter', {
    rest: 0.3, middle: 0.5, mark: [0.755, 0.52], hello: [0.6, 0.35],
    steps: [
      [0, 'The number of the current screen, how many there are, and a line for the whole page.'],
      [0.06, 'The number changes as a move starts. The line fills as the page goes down.'],
      [0.34, 'Inside a long screen the number stays and the line keeps filling.'],
      [0.67, 'With the pointer on it, a numbered list of the screens opens and the page behind it blurs.'],
      [0.8, 'A click on Hello: the number is 01 at once, and the line empties on the way up.'],
    ],
    build: function (nav, items, G) {
      var no = G.h('b', { text: '01' });
      nav.prepend(G.h('span', 'c-count', no, G.h('span', { text: '/ 0' + N })), G.h('span', 'c-line', G.h('i')));
      return function (s) { no.textContent = two(s.current); };
    },
  });

  /* H, Next: the name of the screen that comes next, and a line sweeping down toward it. */
  indicator('next', {
    rest: 0.15, middle: 0.88, openMiddle: 0.68, mark: [0.6, 0.845], hello: [0.68, 0.385],
    steps: [
      [0, 'It says which screen comes next. A line keeps sweeping down toward it.'],
      [0.06, 'As a move starts, the label already names the screen after that one.'],
      [0.5, 'On the last screen there is no next one, so it offers the way back to the top.'],
      [0.67, 'With the pointer on it, a list of all screens opens above it and the lower part of the page blurs.'],
      [0.8, 'A click on Hello goes there, and the label names the second screen again.'],
    ],
    build: function (nav, items, G) {
      var label = G.h('span', 'c-label'), line = G.h('i');
      nav.append(G.h('span', 'c-next', label, G.h('span', 'c-line', line)));
      return function (s) {
        var n = SCREENS[s.current + 1];
        label.textContent = n ? 'next · ' + two(s.current + 1) + ' ' + n.name : 'back to the top';
        G.vars(line, { sweep: G.move((s.t * 5) % 1, 0, 0.7) * 2 - 1 }); // five sweeps a loop, 2.4 s each
      };
    },
  });

  /* Header colours: one slow move on three kinds of page. Each header uses the rule made for that page, and flips at another moment. */
  G.demo('header-colours', {
    duration: 12000,
    rest: 0.335,
    steps: [
      [0, 'Three pages, one header on each. Its text is white because the screen under it asks for white.'],
      [0.08, 'The same slow move starts on all three. The small square is the spot that under and point read.'],
      [0.262, 'point: the picture shrinks, and the header turns black once the ground shows at the square.'],
      [0.29, 'nearest: two colours blend, and the header turns black halfway, when the new screen is the closer one.'],
      [0.415, 'under: the header turns black last, when the edge of the new screen passes the square. On the way back it turns first.'],
    ],
    setup: function (stage, G) {
      var slow = G.bezier(0.35, 0, 0.65, 1); // slowed for the eye; the real moves take 0.7 s with the library's own easing
      function k(t) { return slow(G.seg(t, 0.08, 0.5)) - slow(G.seg(t, 0.62, 0.94)); }
      var CARD = { x: 0.16, y: 0.3, w: 0.68, h: 0.5 }, LOOK = 0.11; // the shrunk picture; the header's middle
      function white(kind, v) { return kind === 'under' ? 1 - v > LOOK : kind === 'nearest' ? v < 0.5 : CARD.y * v < LOOK; }
      var flip = { under: 1 - LOOK, nearest: 0.5, point: LOOK / CARD.y };
      var cols = [['under', 'The section under the header'], ['nearest', 'The screen closest to its place'], ['point', 'What is painted at that spot']].map(function (d, i) {
        var kind = d[0], a = G.screen('violet', G.word('1')), b = G.screen('lime', G.word('2'));
        var over = kind === 'nearest' ? G.h('div', 'h-words', G.word('1'), G.word('2')) : null;
        var head = G.h('div', 'h-head', G.h('b', { text: 'Name' }), kind === 'nearest' ? null : G.h('i', 'h-look'), G.h('span', 'h-menu'));
        var win = G.h('div', 'h-win', kind === 'point' ? b : a, kind === 'point' ? a : b, over, head);
        var bar = G.h('div', { class: 'h-bar', vars: { flip: flip[kind] } }, G.h('i', 'h-fill'), G.h('i', 'h-flip'));
        var el = G.h('div', { class: 'h-col h-' + kind, vars: { i: i } }, win, bar, G.value(kind), G.note(d[1]));
        stage.append(el);
        return { kind: kind, el: el, a: a, head: head };
      });
      var wheel = G.input('wheel');
      stage.append(wheel, G.note('How far the move is. The tick is where the header turns.'));
      return function (t) {
        var v = k(t);
        cols.forEach(function (c) {
          var sum = 0;
          for (var j = 0; j < 8; j++) sum += white(c.kind, k(Math.max(0, t - 0.0167 * j / 7))) ? 1 : 0; // the 0.2 s fade
          G.vars(c.el, { k: v, ink: sum / 8 });
          if (c.kind === 'point') c.a.style.clipPath = 'inset(' + [CARD.y, 1 - CARD.x - CARD.w, 1 - CARD.y - CARD.h, CARD.x].map(function (n) { return (n * v * 100).toFixed(2) + '%'; }).join(' ') + ')';
        });
        G.vars(wheel, { on: Math.max(G.pulse(t, 0.08, 0.03), G.pulse(t, 0.62, 0.03)), dir: t < 0.55 ? 1 : -1 });
      };
    },
  });
})(window.Guide);
