/*
 * The guide's drawing engine (guide/index.html: the slider and the morph explained for a person).
 * A classic script, no modules and no build: the page is published as an artifact, whose frame has no origin for imports.
 *
 * A DRAWING is a miniature that plays out what one part of the libraries does. It is registered by name and drawn as a
 * pure function of t, 0 to 1 over one loop, so it can be played, paused, scrubbed by hand and shown as a still:
 *
 *   Guide.demo('card', {
 *     duration: 7000,                    // ms for one loop
 *     rest: 0.45,                        // the t a still shows (overview tile, reduced motion): the most telling frame
 *     steps: [                           // what happens, in a person's words; the line under the drawing shows the current one
 *       [0,    'The page fills the screen.'],
 *       [0.12, 'One gesture: it closes to a card in the middle.'],
 *     ],
 *     setup(stage, G) {                  // once: build the DOM into the stage, return draw(t)
 *       const box = G.h('div', 'box');
 *       stage.append(box);
 *       return (t) => { G.vars(box, { k: G.move(t, 0.12, 0.4) }); };
 *     },
 *   });
 *
 * RULES OF A DRAWING
 *  1. Pure: draw(t) sets styles from t alone. No timers, no requestAnimationFrame, no state kept between calls, no listeners.
 *  2. It loops: t = 1 looks like t = 0 (play there and back, or come round). Hold still for the first 6 to 8 % and at each stop.
 *  3. Size free: the stage is a size container, 16:10, from about 200 px (overview tile) to 640 px wide. Use %, cqw and cqh,
 *     never px, except 1px for hairlines. Words must still read at 480 px; in a tile, `.m-note` texts are hidden by the page.
 *  4. Cheap: build the DOM once in setup; in draw write transforms, opacity, clip-path and custom properties only.
 *  5. Scoped CSS: a group's own stylesheet starts every selector with [data-demo="<name>"]. Shared pieces are in guide.css
 *     (classes m-*), made by the helpers below.
 *  6. The house look: flat palette colours (m-c-*), 1px hairlines, square corners, no shadows, no gradients unless the real
 *     thing has one, squares not dots, Barlow for words, JetBrains Mono (var(--mono)) only for values a system writes.
 *  7. True to the source: a drawing shows what the code does (same boxes, same order, same easing), reduced to its idea.
 *
 * HELPERS (the G passed to setup, also window.Guide)
 *   G.h(tag, classOrProps, ...children)   element; props: { class, style: {…}, text, attrs: {…}, vars: {…} }
 *   G.svg(tag, attrs, ...children)        SVG element
 *   G.vars(el, { k: 0.5, x: '10%' })      sets --k, --x
 *   G.css(el, { opacity: 0.5 })           sets inline styles
 *   G.clamp(x, a = 0, b = 1), G.lerp(a, b, k), G.seg(t, a, b)   seg: 0 before a, 1 after b, linear between
 *   G.ease(x)                             the libraries' easing, cubic-bezier(.7, 0, .2, 1)
 *   G.move(t, a, b)                       ease(seg(t, a, b)): one move of the slider between t = a and t = b
 *   G.bezier(x1, y1, x2, y2)              another easing as a function
 *   G.pulse(t, at, len = 0.05)            0 → 1 → 0 round `at`: for lighting an input glyph when the gesture happens
 *   G.screen(colour, ...children)         div.m-screen.m-c-<colour>: a flat screen (lime cyan violet orange pink green blue
 *                                         paper ink teal red yellow), sets --m-bg and --m-fg
 *   G.word(text), G.shot(), G.lines(n)    a giant word, a screenshot stand-in, n lines of text as bars
 *   G.note(text)                          a small label in the drawing (hidden in overview tiles)
 *   G.value(text)                         a mono read-out (a value a system writes, e.g. --slider-p: -0.42)
 *   G.input('wheel' | 'key', label?)      an input glyph in the stage's corner; light it with G.vars(el, { on: 0…1 });
 *                                         the wheel's tick moves down as it lights, up with { dir: -1 }
 *   G.pointer('cursor' | 'touch')         a pointer anywhere on the stage: G.vars(el, { x: 0…1, y: 0…1, on: 0…1 })
 *   G.page({ colours: [...], axis: 'y' }) a page seen through the browser window, the screens outside it dimmed:
 *                                         returns { el, page, frame, screens, at(pos) }; pos in screens, 0 = the first in place.
 *                                         Window box: --vx --vy --vw --vh on el (fractions of the stage, default .3 .3 .4 .4).
 *
 * Check a group with the harness: node guide/shoot.mjs <group> [out.png] (stills of every drawing of demos/<group>.js).
 */
(function () {
  'use strict';

  var defs = new Map();
  var instances = [];
  var reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var SVG = 'http://www.w3.org/2000/svg';

  function clamp(x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, x)); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function seg(t, a, b) { return b === a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)); }
  function pulse(t, at, len) { len = len || 0.05; return clamp(1 - Math.abs(t - at) / len); }

  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function fx(u) { return ((ax * u + bx) * u + cx) * u; }
    function fy(u) { return ((ay * u + by) * u + cy) * u; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var lo = 0, hi = 1, u = x;
      for (var i = 0; i < 24; i++) { var e = fx(u) - x; if (Math.abs(e) < 1e-5) break; if (e > 0) hi = u; else lo = u; u = (lo + hi) / 2; }
      return fy(u);
    };
  }
  var ease = bezier(0.7, 0, 0.2, 1);
  function move(t, a, b) { return ease(seg(t, a, b)); }

  function vars(el, map) { for (var k in map) el.style.setProperty('--' + k, String(map[k])); return el; }
  function css(el, map) { for (var k in map) el.style[k] = map[k]; return el; }
  function fill(el, props, kids) {
    if (typeof props === 'string') el.setAttribute('class', props);
    else if (props) {
      if (props.class) el.setAttribute('class', props.class);
      if (props.text !== undefined) el.textContent = props.text;
      if (props.style) css(el, props.style);
      if (props.vars) vars(el, props.vars);
      if (props.attrs) for (var a in props.attrs) el.setAttribute(a, props.attrs[a]);
    }
    for (var i = 0; i < kids.length; i++) { var k = kids[i]; if (k === null || k === undefined || k === false) continue; el.append(k); }
    return el;
  }
  function h(tag, props) { return fill(document.createElement(tag), props, Array.prototype.slice.call(arguments, 2)); }
  function svg(tag, attrs) {
    var el = document.createElementNS(SVG, tag);
    for (var a in attrs || {}) el.setAttribute(a, attrs[a]);
    var kids = Array.prototype.slice.call(arguments, 2);
    for (var i = 0; i < kids.length; i++) if (kids[i]) el.append(kids[i]);
    return el;
  }

  /* shared pieces */
  function screen(colour) { return fill(h('div', 'm-screen m-c-' + colour), null, Array.prototype.slice.call(arguments, 1)); }
  function word(text) { return h('div', { class: 'm-word', text: text }); }
  function shot() { return h('div', 'm-shot'); }
  function lines(n) { var el = h('div', 'm-lines'); for (var i = 0; i < (n || 3); i++) el.append(h('i')); return el; }
  function note(text) { return h('div', { class: 'm-note', text: text }); }
  function value(text) { return h('div', { class: 'm-value', text: text }); }

  function glyph(kind, label) {
    var s = svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    if (kind === 'wheel') {
      s.append(svg('rect', { x: 5, y: 1, width: 14, height: 22, class: 'm-g-fill' }));
      s.append(svg('rect', { x: 5, y: 1, width: 14, height: 22, class: 'm-g-line' }));
      s.append(svg('line', { x1: 12, y1: 7, x2: 12, y2: 12, class: 'm-g-line m-g-tick' }));
    } else if (kind === 'key') {
      s.append(svg('rect', { x: 1, y: 1, width: 22, height: 22, class: 'm-g-fill' }));
      s.append(svg('rect', { x: 1, y: 1, width: 22, height: 22, class: 'm-g-line' }));
      var tx = svg('text', { x: 12, y: 16.5, 'text-anchor': 'middle', class: 'm-g-text' });
      tx.textContent = label || '↓';
      if (label && label.length > 1) tx.setAttribute('class', 'm-g-text m-g-text--long');
      s.append(tx);
    } else if (kind === 'cursor') {
      s.append(svg('rect', { x: 0, y: 0, width: 9, height: 9, class: 'm-g-fill' }));
      s.append(svg('path', { d: 'M4.5 4.5 L4.5 19 L8.6 15.2 L11.4 21.5 L13.8 20.4 L11 14.2 L16.5 14.2 Z', class: 'm-g-line m-g-solid' }));
    } else { // touch
      s.append(svg('rect', { x: 6, y: 6, width: 12, height: 12, class: 'm-g-fill' }));
      s.append(svg('rect', { x: 6, y: 6, width: 12, height: 12, class: 'm-g-line' }));
    }
    return s;
  }
  function input(kind, label) { return h('div', 'm-input m-input--' + kind, glyph(kind, label)); }
  function pointer(kind) { return h('div', 'm-pointer m-pointer--' + (kind || 'cursor'), glyph(kind || 'cursor')); }

  function page(opts) {
    opts = opts || {};
    var axis = opts.axis === 'x' ? 'x' : 'y';
    var list = (opts.screens || (opts.colours || ['lime', 'cyan', 'violet']).map(function (c) { return screen(c); }));
    var pg = h('div', 'm-page m-page--' + axis);
    list.forEach(function (s, i) { vars(s, { i: i }); pg.append(s); });
    var frame = h('div', 'm-frame');
    var el = h('div', 'm-win', pg, frame);
    return { el: el, page: pg, frame: frame, screens: list, at: function (pos) { vars(pg, { pos: pos }); } };
  }

  /* one drawing in one place */
  function make(host, name, stillAt) {
    var def = defs.get(name);
    var stage = h('div', 'mini__stage');
    host.textContent = '';
    host.append(stage);
    var inst = { host: host, name: name, def: def, stage: stage, t: 0, draw: null, visible: false, hover: false, paused: false, started: false, thumb: host.classList.contains('mini--thumb'), still: stillAt !== undefined };
    if (!def) { stage.append(h('p', { class: 'mini__missing', text: 'Drawing to come: ' + name })); return inst; }
    try { inst.draw = def.setup(stage, api); } catch (err) { fail(inst, err); }
    inst.t = stillAt !== undefined ? stillAt : (def.rest === undefined ? 0 : def.rest);
    if (!inst.thumb && !inst.still) controls(inst);
    render(inst);
    return inst;
  }
  function fail(inst, err) {
    inst.draw = null;
    inst.stage.textContent = '';
    inst.stage.append(h('p', { class: 'mini__missing', text: 'This drawing failed: ' + inst.name }));
    console.error('[guide] drawing "' + inst.name + '"', err);
  }
  function stepAt(def, t) {
    var steps = def.steps || [], at = -1;
    for (var i = 0; i < steps.length; i++) if (t + 1e-6 >= steps[i][0]) at = i;
    return at;
  }
  function render(inst) {
    if (inst.draw) { try { inst.draw(inst.t); } catch (err) { fail(inst, err); } }
    if (inst.scrub && document.activeElement !== inst.scrub) inst.scrub.value = String(Math.round(inst.t * 1000));
    if (inst.say) {
      var i = stepAt(inst.def, inst.t);
      if (i !== inst.step) {
        inst.step = i;
        inst.sayNo.textContent = i < 0 ? '' : String(i + 1);
        inst.sayText.textContent = i < 0 ? '' : inst.def.steps[i][1];
        if (inst.ticks) inst.ticks.forEach(function (tk, n) { tk.toggleAttribute('data-on', n === i); });
      }
    }
  }
  function controls(inst) {
    var def = inst.def, id = 'scrub-' + inst.name;
    var btn = h('button', { class: 'mini__play', attrs: { type: 'button', id: 'play-' + inst.name } });
    var scrub = h('input', { class: 'mini__scrub', attrs: { type: 'range', min: '0', max: '1000', step: '1', id: id, 'aria-label': 'Move through the drawing by hand' } });
    var track = h('div', 'mini__track', scrub);
    inst.ticks = (def.steps || []).map(function (s) { var tk = h('i', { class: 'mini__tick', vars: { at: s[0] } }); track.append(tk); return tk; });
    inst.sayNo = h('span', 'mini__no');
    inst.sayText = h('span', 'mini__text');
    inst.say = h('p', 'mini__say', inst.sayNo, inst.sayText);
    inst.scrub = scrub;
    inst.btn = btn;
    inst.host.append(h('div', 'mini__bar', btn, track), inst.say);
    function label() { btn.textContent = playing(inst) ? 'Pause' : 'Play'; }
    inst.label = label;
    btn.addEventListener('click', function () {
      if (playing(inst)) inst.paused = true; else { inst.paused = false; inst.started = true; }
      label(); kick();
    });
    scrub.addEventListener('input', function () { inst.paused = true; inst.t = Number(scrub.value) / 1000; render(inst); label(); });
    scrub.addEventListener('change', function () { scrub.blur(); });
    label();
  }
  function playing(inst) {
    if (!inst.draw || inst.still) return false;
    if (inst.thumb) return inst.hover && !reduced.matches;
    return inst.visible && !inst.paused && (!reduced.matches || inst.started);
  }

  var raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    var dt = Math.min(100, now - (last || now));
    last = now;
    var any = false;
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      if (!playing(inst)) continue;
      any = true;
      inst.t = (inst.t + dt / (inst.def.duration || 6000)) % 1;
      render(inst);
    }
    if (any) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function mount(root) {
    var hosts = (root || document).querySelectorAll('.mini[data-demo]');
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var inst = e.target.__mini;
        if (!inst) return;
        inst.visible = e.isIntersecting;
        if (inst.label) inst.label();
      });
      kick();
    }, { threshold: 0.6 }) : null;
    hosts.forEach(function (host) {
      if (host.__mini) return;
      var inst = make(host, host.getAttribute('data-demo'));
      host.__mini = inst;
      instances.push(inst);
      if (inst.thumb) {
        var over = host.closest('a') || host;
        var on = function () { inst.hover = true; kick(); };
        var off = function () { inst.hover = false; inst.t = inst.def && inst.def.rest !== undefined ? inst.def.rest : 0; render(inst); };
        over.addEventListener('pointerenter', on);
        over.addEventListener('pointerleave', off);
        over.addEventListener('focus', on);
        over.addEventListener('blur', off);
      } else if (io) io.observe(host); else { inst.visible = true; }
    });
    kick();
  }

  var api = {
    demo: function (name, def) { defs.set(name, def); },
    names: function () { return Array.from(defs.keys()); },
    get: function (name) { return defs.get(name); },
    still: function (host, name, t) { return make(host, name, t); },
    stepAt: stepAt,
    mount: mount,
    h: h, svg: svg, vars: vars, css: css, clamp: clamp, lerp: lerp, seg: seg, ease: ease, move: move, bezier: bezier, pulse: pulse,
    screen: screen, word: word, shot: shot, lines: lines, note: note, value: value, input: input, pointer: pointer, page: page,
  };
  window.Guide = api;
  if (reduced.addEventListener) reduced.addEventListener('change', function () { instances.forEach(function (i) { if (i.label) i.label(); }); kick(); });
  document.addEventListener('DOMContentLoaded', function () { if (!document.documentElement.hasAttribute('data-guide-manual')) mount(); });
})();
