/* The scroll effects: Stack, Depth, Blend. Plain CSS on the Slider's progress value --slider-p (0 in place, 1 one screen gone, -1 one to come). */
(function (G) {
  'use strict';

  /* Half of the stage, so two pages can play the same move side by side. */
  function half(side, label, read) {
    var column = G.h('div', 'column'); // cut off above and below, so the words stay clear of the page
    for (var i = 3; i < arguments.length; i++) column.append(arguments[i]);
    return G.h('div', 'half half--' + side, G.note(label), column, read);
  }
  function numbered(colours) {
    return colours.map(function (c, i) { return G.screen(c, G.word(String(i + 1))); });
  }
  /* Four moves in one loop: two down, two back up; each of length len. */
  var AT = [0.1, 0.36, 0.6, 0.82];
  function position(t, len) {
    return G.move(t, AT[0], AT[0] + len) + G.move(t, AT[1], AT[1] + len) - G.move(t, AT[2], AT[2] + len) - G.move(t, AT[3], AT[3] + len);
  }
  function light(wheel, t) {
    G.vars(wheel, { on: Math.max.apply(null, AT.map(function (at) { return G.pulse(t, at, 0.03); })), dir: t < 0.5 ? 1 : -1 });
  }

  /* Stack: the same gesture on a plain page and on sticky screens; the covered screen stays, shrinks to 94 % and is shaded by 60 %. */
  G.demo('stack', {
    duration: 12000,
    rest: 0.154,
    steps: [
      [0, 'The same three screens twice: a plain page on the left, a stack on the right.'],
      [0.1, 'One gesture. On the left, screen 1 leaves upwards. On the right it stays, and screen 2 slides over it.'],
      [0.24, 'Screen 1 is still there, underneath: a little smaller and darker, and fully covered.'],
      [0.36, 'The next gesture lays screen 3 on top in the same way.'],
      [0.6, 'Going back up lifts the top screen off, and the one below grows and brightens again.'],
    ],
    setup: function (stage, G) {
      var plain = G.page({ screens: numbered(['lime', 'cyan', 'violet']) });
      var stack = G.page({ screens: numbered(['lime', 'cyan', 'violet']) });
      var name = G.value(''), p = G.value(''), scale = G.value(''), shade = G.value('');
      var wheel = G.input('wheel');
      stage.append(half('l', 'Plain page', null, plain.el), half('r', 'Stack', G.h('div', 'read', name, p, scale, shade), stack.el), wheel);
      return function (t) {
        var pos = position(t, 0.12);
        plain.at(pos);
        stack.at(pos);
        var under = Math.max(0, Math.ceil(pos - 1e-6) - 1), k = G.clamp(pos - under); // the screen being covered
        name.textContent = 'screen ' + (under + 1);
        p.textContent = '--slider-p ' + k.toFixed(2);
        scale.textContent = 'scale   ' + (1 - k * 0.06).toFixed(2);
        shade.textContent = 'shade   ' + Math.round(k * 60) + '%';
        light(wheel, t);
      };
    },
  });

  /* Depth: one slide's move with its three layers; the bars below are the way each layer has gone, as long as in the window. */
  G.demo('depth', {
    duration: 10000,
    rest: 0.23,
    steps: [
      [0, 'A strip of slides. Each slide has three layers: a shape at the back, a number, and text in front.'],
      [0.12, 'The strip moves one slide to the left, slowed down here. The three layers move at three speeds.'],
      [0.36, 'The bars show how far each one went. The number went one slide width with the strip, the shape less, the text more.'],
      [0.56, 'Back the other way, each layer returns to its place at its own speed.'],
    ],
    setup: function (stage, G) {
      var slides = ['orange', 'violet', 'cyan'].map(function (c, i) {
        return G.screen(c, G.h('div', 'layer layer--shape', G.h('i')), G.h('div', 'layer', G.word('C' + (i + 1))), G.h('div', 'layer layer--text', G.lines(2)));
      });
      var strip = G.page({ axis: 'x', screens: slides });
      var bars = [['Shape', 0.6], ['Number', 1], ['Text', 1.3]].map(function (b, i) {
        return G.h('div', { class: 'way', vars: { row: i, far: b[1] } }, G.note(b[0]), G.h('div', 'way__rail', G.h('i')), G.value(b[1] + '×'));
      });
      var key = G.input('key', '→'), arrow = key.querySelector('text');
      stage.append(strip.el, key);
      bars.forEach(function (b) { stage.append(b); });
      return function (t) {
        var pos = G.move(t, 0.12, 0.36) - G.move(t, 0.56, 0.8);
        strip.at(pos);
        slides.forEach(function (s, i) { G.vars(s, { p: pos - i }); });
        bars.forEach(function (b) { G.vars(b, { k: pos }); });
        arrow.textContent = t > 0.46 && t < 0.9 ? '←' : '→';
        G.vars(key, { on: Math.max(G.pulse(t, 0.12, 0.035), G.pulse(t, 0.56, 0.035)) });
      };
    },
  });

  /* Blend: the same move with a seam (each screen paints itself) and as one background, each colour over the last by 1 + its --slider-p. */
  G.demo('blend', {
    duration: 12000,
    rest: 0.154,
    steps: [
      [0, 'The same three screens twice: a plain page on the left, a blend on the right.'],
      [0.1, 'One gesture. On the left a seam travels up the window. On the right the whole window turns from violet to orange.'],
      [0.24, 'The colour kept pace with screen 2: halfway in, the window was halfway between the two.'],
      [0.36, 'The next move blends orange into cyan. Only the content travels.'],
      [0.6, 'Going back up, the colours blend back the same way.'],
    ],
    setup: function (stage, G) {
      var names = ['violet', 'orange', 'cyan'], rgb = [[108, 75, 255], [255, 138, 61], [42, 212, 245]];
      var plain = G.page({ screens: numbered(names) });
      var ghost = G.page({ screens: numbered(names) }); // the transparent screens outside the window, as outlines
      var live = G.page({ screens: numbered(names) });
      ghost.el.classList.add('ghost');
      live.el.classList.add('live');
      var read = G.value(''), wheel = G.input('wheel');
      stage.append(half('l', 'Plain page', null, plain.el), half('r', 'Blend', G.h('div', 'read', G.value('background'), read), ghost.el, live.el), wheel);
      return function (t) {
        var pos = position(t, 0.12);
        [plain, ghost, live].forEach(function (p) { p.at(pos); });
        var c = rgb.reduce(function (under, over, i) {
          var a = G.clamp(1 + pos - i);
          return under.map(function (v, n) { return G.lerp(v, over[n], a); });
        }, [0, 0, 0]).map(Math.round).join(' ');
        G.vars(live.el, { blend: 'rgb(' + c + ')' });
        read.textContent = 'rgb(' + c + ')';
        light(wheel, t);
      };
    },
  });
})(window.Guide);
