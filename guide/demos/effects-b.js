/* Two track effects: Split and Grow (demo/card.html D and E). The stage is the browser window; one gesture plays one stop. */
(function (G) {
  'use strict';

  /* one timeline for both: to stop 1, to stop 2, and back; a and b are the track's --track-a and --track-b */
  var DOWN = [0.08, 0.36], UP = [0.66, 0.84], LEN = 0.12;
  function stops(t) {
    return {
      a: G.move(t, DOWN[0], DOWN[0] + LEN) - G.move(t, UP[1], UP[1] + LEN),
      b: G.move(t, DOWN[1], DOWN[1] + LEN) - G.move(t, UP[0], UP[0] + LEN),
    };
  }
  function play(stage, wheel, read, t) {
    var s = stops(t), on = 0;
    DOWN.concat(UP).forEach(function (at) { on = Math.max(on, G.pulse(t, at, 0.03)); });
    G.vars(stage, s);
    G.vars(wheel, { on: on, dir: t < 0.57 ? 1 : -1 });
    read.textContent = '--track-a: ' + s.a.toFixed(2) + '  --track-b: ' + s.b.toFixed(2);
  }

  /* Split: three windows onto one picture; the gaps open through its words, then a project rises into each window. */
  G.demo('split', {
    duration: 11000,
    rest: 0.28,
    steps: [
      [0, 'One page fills the screen, with giant words across it.'],
      [0.08, 'One gesture: the page breaks into three cards. The words stay where they are, and the gaps cut through them.'],
      [0.36, 'The next gesture: a project rises into each card from below, one after the other.'],
      [0.66, 'Going up, the projects sink away again.'],
      [0.84, 'One more gesture up, and the cards close to one page.'],
    ],
    setup: function (stage, G) {
      var sun = function () { return G.screen('blue', G.word('Selected work')); };
      var base = G.h('div', 'base', sun());
      var wins = [['orange', 'One'], ['pink', 'Two'], ['teal', 'Three']].map(function (p, i) {
        var project = G.screen(p[0], G.shot(), G.word(p[1]));
        project.classList.add('project');
        return G.h('div', { class: 'win', vars: { i: i } }, sun(), project);
      });
      var wheel = G.input('wheel'), read = G.value('');
      stage.append(base, wins[0], wins[1], wins[2], read, wheel);
      return function (t) { play(stage, wheel, read, t); };
    },
  });

  /* Grow: a window beside the text opens until it is the screen; its picture keeps its size; then the giant word rises in. */
  G.demo('grow', {
    duration: 11000,
    rest: 0.118,
    steps: [
      [0, 'A card sits beside its text. It is a small window onto a whole page.'],
      [0.08, 'One gesture: the card grows until it is the screen. The text fades, and the picture inside keeps its size.'],
      [0.36, 'The next gesture: the giant word of the page rises in.'],
      [0.66, 'Going up, the word leaves first.'],
      [0.84, 'One more gesture up, and the page is a card beside its text again.'],
    ],
    setup: function (stage, G) {
      var text = G.h('div', 'text', G.h('b', { text: 'Hello' }), G.lines(4));
      var win = G.h('div', 'win', G.screen('yellow', G.shot(), G.word('Hello')));
      var wheel = G.input('wheel'), read = G.value('');
      stage.append(text, win, read, wheel);
      return function (t) { play(stage, wheel, read, t); };
    },
  });
})(window.Guide);
