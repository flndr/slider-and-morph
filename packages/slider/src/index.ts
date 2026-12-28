/**
 * slider: one gesture moves one screen. The page keeps its native scroll; the library decides where a gesture goes
 * and animates window.scrollTo itself. See README.md for usage.
 */
import { clamp, devicePx, linear, parseDuration, parseEasing, tween, written, type Ease, type Tween } from './animate';
import { drag } from './drag';
import { hasScrollEnd, LINE, normalise, ownsKey, samePage, scroller, speed, WheelTracker } from './input';
import { progress, type Progress } from './progress';
import { strip, type Strip, type StripContext } from './slides';
import type { Decision, EdgeDetail, Slider, MoveDetail, Options, SlideDetail, Trigger } from './types';

export type * from './types';

const DEFAULTS = {
  sections: '[data-slider-section]',
  slides: '[data-slider-slides]',
  when: 'all',
  hash: 'replace' as Options['hash'],
  settle: true,
  ignore: '',
  gestureGap: 200,
  minDelta: 4,
  touchThreshold: 0.05,
  progress: false,
  fast: 0,
  drag: false as Options['drag'],
};
type Opts = Options & typeof DEFAULTS;

const withDefaults = (x: Options): Opts => {
  const r = { ...DEFAULTS, ...x } as Record<string, unknown>;
  for (const [k, v] of Object.entries(DEFAULTS)) if (r[k] === undefined) r[k] = v;
  return r as unknown as Opts;
};

const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

interface Hit { section: number; slide: number | null; el: Element | null }
interface Move { trigger: Trigger; instant?: boolean; el?: Element | null; slide?: number | null; y?: number; ms?: number }

export function slider(root: HTMLElement, options: Options = {}): Slider {
  const html = document.documentElement;
  let o = withDefaults(options);
  let sections: HTMLElement[] = [], strips: (Strip | null)[] = [], links: [HTMLElement, string][] = [], managed = new Set<Element>();
  let current = 0, on = false, off = false, dead = false;
  let moving = false, stopMove: (() => void) | null = null;
  const own = written(() => scrollY); // where we put the page, which iOS reports late
  let inner: { raf: number; y: number; target: number; t: number } | null = null;
  // what the running wheel gesture has done so far: a gesture that moved or scrolled inside does not move again on its own tail
  let stream: 'idle' | 'inner' | 'moved' = 'idle', xStream: 'idle' | 'moved' = 'idle';
  // a touch gesture; 'inner' scrolls a tall section under the finger: the page never scrolls natively, so iOS keeps its toolbar
  // at full size and the viewport at the height the screens are made for (Tom, 2026-11-05, option A)
  let touch: {
    x: number; y: number; t: number; axis: 'x' | 'y'; mode: 'native' | 'page' | 'inner' | 'slide' | null; done: boolean;
    from: number; samples: [number, number][];
  } | null = null;
  let selfFocus = false, settleTimer = 0, resizeTimer = 0, trackRaf = 0, size = [innerWidth, innerHeight];
  let quietSince = -Infinity; // when the last move or slide arrived
  let userMoved = false; // the reader moved before the page finished loading
  let loose = false; // settle is off and an outside scroll left the page between sections: a resize keeps it there
  let offset = 0; // how far into the current section the page is (only a tall one has room): a resize keeps it
  let resizing = false; // a realign is pending: scrolls the browser makes while the layout changes are not the reader's
  let flow: (number | null)[] = []; // where sticky sections sit in the page (L2)
  let prog: Progress | null = null; // progress values (L1)
  let run: Tween | null = null, runDetail: MoveDetail | null = null; // the running section move, for L4
  // the wheel gesture that just started a move: its first 60 ms decide how fast the move goes (L4)
  let gesture: { t: number; sum: number; base: number; retime: (ms: number) => void } | null = null;
  let yEdged = false, xEdged = false; // this wheel gesture already reported an edge (L3)
  const edgeTimers = new Map<HTMLElement, number>();
  const wheelY = new WheelTracker(o.gestureGap, o.minDelta), wheelX = new WheelTracker(o.gestureGap, o.minDelta);
  const touched: [CSSStyleDeclaration, string, string, string][] = [];
  const tabbed = new Set<HTMLElement>();
  const easings = new Map<string, Ease>();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)');
  let when = matchMedia(o.when);
  const modal = (() => { try { document.querySelector(':modal'); return '[aria-modal="true"],:modal'; } catch { return '[aria-modal="true"]'; } })();

  // ---- geometry -------------------------------------------------------------------------------------------------

  const vh = () => html.clientHeight;
  const maxY = () => Math.max(0, html.scrollHeight - vh());
  /** Where section i sits: start = its top; a section taller than the viewport also has an end (bottom aligned). Clamped to the page end (F8). */
  /**
   * A sticky section reports where it is stuck, not where it sits in the page (measured in Chromium and Firefox, for
   * offsetTop and getBoundingClientRect alike). So sticky sections are measured once per layout without stickiness (L2).
   */
  const measure = () => {
    const sticky = sections.map(s => getComputedStyle(s).position === 'sticky');
    flow = [];
    if (!sticky.includes(true)) return;
    const was = sections.map(s => [s.style.getPropertyValue('position'), s.style.getPropertyPriority('position')]);
    sections.forEach((s, i) => sticky[i] && s.style.setProperty('position', 'relative', 'important'));
    flow = sections.map((s, i) => (sticky[i] ? s.getBoundingClientRect().top + scrollY : null));
    sections.forEach((s, i) => {
      if (!sticky[i]) return;
      was[i][0] ? s.style.setProperty('position', was[i][0], was[i][1]) : s.style.removeProperty('position');
      if (s.getAttribute('style') === '') s.removeAttribute('style');
    });
  };
  const topOf = (i: number) => flow[i] ?? sections[i].getBoundingClientRect().top + scrollY;
  const range = (i: number) => {
    const r = sections[i].getBoundingClientRect(), m = maxY(), top = topOf(i), tall = r.height > vh() + 1;
    const start = Math.min(m, devicePx(top));
    return { start, end: tall ? Math.min(m, devicePx(top + r.height - vh())) : start, tall };
  };
  /** The section whose range is closest to y; a tie keeps the current one. */
  const nearest = (y = own.at()) => {
    const dist = (i: number) => { const r = range(i); return y < r.start ? r.start - y : y > r.end ? y - r.end : 0; };
    let best = current, bd = dist(current);
    sections.forEach((_, i) => { const d = dist(i); if (d < bd - 1) { bd = d; best = i; } });
    return best;
  };
  /** While off: the section under the middle of the viewport, the last one at the page end. */
  const atCenter = () => {
    if (scrollY >= maxY() - 1) return sections.length - 1;
    let n = 0;
    sections.forEach((_, i) => { if (topOf(i) - scrollY <= vh() / 2) n = i; });
    return n;
  };
  const canInner = (dir: number) => {
    const r = range(current), y = inner ? inner.target : own.at();
    return r.tall && (dir > 0 ? y < r.end - 1 : y > r.start + 1);
  };
  const scrollPad = () => parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;

  // ---- state, events, styles ------------------------------------------------------------------------------------

  const emit = (type: string, detail: MoveDetail | SlideDetail | EdgeDetail | { enabled: boolean }, cancelable = false) =>
    root.dispatchEvent(new CustomEvent(type, { detail, cancelable, bubbles: true }));
  const detail = (from: number, to: number, trigger: Trigger, duration = 0): MoveDetail => ({
    from, to, fromSection: sections[from], toSection: sections[to], direction: to > from ? 'down' : to < from ? 'up' : 'none', trigger, duration,
  });
  /** Input tried to go past the first or last section or slide (L3): an event, and an attribute for 400 ms for a CSS nudge. */
  const edge = (which: EdgeDetail['edge'], trigger: Trigger, el: HTMLElement = html) => {
    const sl = strips[current];
    emit('slider:edge', { edge: which, trigger, section: current, slide: sl ? sl.index : null });
    el.removeAttribute('data-slider-edge');
    void el.offsetWidth; // restart a CSS animation keyed to the attribute
    el.setAttribute('data-slider-edge', which);
    clearTimeout(edgeTimers.get(el));
    edgeTimers.set(el, window.setTimeout(() => el.removeAttribute('data-slider-edge'), 400));
  };
  const mark = (i: number) => {
    current = i;
    sections.forEach((s, j) => { s.toggleAttribute('data-slider-current', j === i); if (j === i) s.setAttribute('data-slider-seen', ''); });
    links.forEach(([el, id]) => el.setAttribute('aria-current', String(id === sections[i].id)));
  };
  /** The current section changed without a move of ours (tracking, settling): tell, then mark. */
  const shift = (n: number, trigger: Trigger) => {
    if (n === current) return;
    const d = detail(current, n, trigger);
    emit('slider:leave', d);
    mark(n);
    emit('slider:arrive', d);
    writeHash();
  };
  const style = (el: HTMLElement, prop: string, v: string) => {
    touched.push([el.style, prop, el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]);
    el.style.setProperty(prop, v);
  };
  /** Puts back every inline style we set, then, when on, sets ours again. */
  const restyle = () => {
    for (const [s, p, v, pr] of touched.reverse()) v ? s.setProperty(p, v, pr) : s.removeProperty(p);
    touched.length = 0;
    [html, ...managed].forEach(el => { if (el.getAttribute('style') === '') el.removeAttribute('style'); });
    if (!on) return;
    style(html, 'scroll-snap-type', 'none'); // CSS snap is the no-JS fallback; it would catch every frame of a move
    style(html, 'scroll-behavior', 'auto'); // focus and hash jumps land at once, the move animates
    style(html, 'overscroll-behavior-y', 'none'); // no pull-to-refresh or rubber band fighting a swipe
    style(html, 'overflow-anchor', 'none'); // scroll anchoring would shift the page when content changes inside the current section
    managed.forEach(b => { style(b as HTMLElement, 'scroll-snap-type', 'none'); style(b as HTMLElement, 'scroll-behavior', 'auto'); });
  };
  const timing = () => {
    if (o.reducedMotion ?? reduce.matches) return { ms: 0, ease: linear };
    const cs = getComputedStyle(root);
    const ms = o.duration ?? parseDuration(cs.getPropertyValue('--slider-duration')) ?? 700;
    if (typeof o.easing === 'function') return { ms, ease: o.easing };
    const s = o.easing ?? (cs.getPropertyValue('--slider-easing').trim() || 'cubic-bezier(.7, 0, .2, 1)');
    let ease = easings.get(s);
    if (!ease) { ease = parseEasing(s) ?? parseEasing('ease')!; easings.set(s, ease); }
    return { ms, ease };
  };
  const setY = (y: number) => { window.scrollTo({ top: y, behavior: 'instant' }); own.add(y); };
  /** Moves focus without scrolling (K6); the section or slide becomes focusable for it. */
  const focus = (el: HTMLElement) => {
    if (!el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '-1'); tabbed.add(el); }
    selfFocus = true;
    el.focus({ preventScroll: true });
    selfFocus = false;
  };
  const writeHash = () => {
    if (!on || !o.hash || !sections.length) return;
    const here = location.hash ? resolve(location.hash) : null;
    if (here?.el && here.section === current) return; // a deep link into the current section (#long-end) stays until we leave it
    const sl = strips[current], slid = !!sl && sl.index > 0;
    const id = (slid && sl.slides[sl.index].id) || (current > 0 || slid ? sections[current].id : '');
    const want = id ? `#${id}` : '';
    if (decode(location.hash) === want) return;
    const url = want || location.pathname + location.search;
    if (o.hash === 'push') history.pushState(null, '', url);
    else history.replaceState(history.state, '', url);
  };

  // ---- moving ---------------------------------------------------------------------------------------------------

  const move = (target: number, m: Move): Promise<boolean> => new Promise(resolve => {
    if (dead || !sections.length) return resolve(false);
    const to = clamp(target, 0, sections.length - 1), from = current, r = range(to);
    // an element inside a tall section is brought to the top; a gesture coming from below into a tall section lands at its
    // bottom (scrolling back up through it); a jump to a named place (a link, the address, the API) lands at its top (2026-11-10:
    // a link to a part of the home starts it, wherever the page was)
    const named = m.trigger === 'link' || m.trigger === 'hash' || m.trigger === 'api';
    const y = m.y ?? (m.el && r.tall ? clamp(devicePx(m.el.getBoundingClientRect().top + scrollY - scrollPad()), r.start, r.end)
      : r.tall && to < from && !named ? r.end : r.start);
    const sl = m.slide != null ? strips[to] : null;
    const slide = () => sl && void sl.go(m.slide!, m.trigger, m.instant || to !== from); // another section's strip is off-screen: set it at once
    if (!on) {
      // off: the browser scrolls, tracking reports where it lands
      slide();
      window.scrollTo({ top: y, behavior: m.instant || !timing().ms ? 'instant' : 'smooth' });
      return resolve(true);
    }
    const t = m.instant ? { ms: 0, ease: linear } : timing();
    const ms = t.ms === 0 ? 0 : m.ms ?? t.ms;
    const d = detail(from, to, m.trigger, Math.round(ms));
    if (to !== from && !emit('slider:leave', d, true)) return resolve(false);
    slide();
    const here = own.at();
    if (to === from && Math.abs(here - y) < 1) return resolve(true);
    stopMove?.();
    stopInner();
    const hadFocus = to !== from && sections[from].contains(document.activeElement);
    moving = true;
    html.setAttribute('data-slider-moving', '');
    html.setAttribute('data-slider-direction', y > here ? 'down' : 'up');
    if (to !== from) mark(to);
    if (hadFocus) focus(sections[to]);
    // a scroll the browser made just before (a hash jump) and reports a frame later is not an interruption
    own.add(scrollY);
    own.add(here);
    if (m.trigger !== 'hash' && m.trigger !== 'settle') userMoved = true;
    loose = false;
    const y0 = here;
    prog?.move(0);
    runDetail = d;
    const tw = tween(y0, y, ms, t.ease, v => { setY(v); prog?.move(y === y0 ? 1 : (v - y0) / (y - y0)); }, arrived => {
      moving = false;
      stopMove = null;
      run = runDetail = null;
      quietSince = performance.now();
      offset = (arrived ? y : own.at()) - range(to).start;
      html.removeAttribute('data-slider-moving');
      if (arrived) {
        if (to !== from) emit('slider:arrive', d);
        writeHash();
      }
      resolve(arrived);
    });
    if (moving) { stopMove = tw.stop; run = tw; }
  });

  const stopInner = () => { if (inner) cancelAnimationFrame(inner.raf); inner = null; };
  /** Scrolls inside a tall section toward a target that each input pushes further; follows it with a short exponential ease (F11). */
  const innerTo = (delta: number) => {
    const r = range(current);
    if (inner) { inner.target = clamp(inner.target + delta, r.start, r.end); return; }
    const y = own.at(), s = { raf: 0, y, target: clamp(y + delta, r.start, r.end), t: -1 };
    inner = s;
    own.add(y);
    const step = (now: number) => {
      const dt = s.t < 0 ? 16 : Math.max(0, now - s.t);
      s.t = now;
      s.y += (s.target - s.y) * (1 - Math.exp(-dt / 50));
      if (Math.abs(s.target - s.y) < 0.5) { setY(s.target); inner = null; offset = s.target - range(current).start; return; }
      setY(s.y);
      s.raf = requestAnimationFrame(step);
    };
    s.raf = requestAnimationFrame(step);
  };

  // ---- addresses ------------------------------------------------------------------------------------------------

  const byId = (hash: string) => {
    const id = decode(hash.replace(/^#/, ''));
    return (id && document.getElementById(id)) || (!id || id === 'top' ? sections[0] ?? null : null);
  };
  /** A section index, an id or an element, as section, slide and (for a place inside a section) the element. */
  const resolve = (target: number | string | Element): Hit | null => {
    if (typeof target === 'number') return sections[target] ? { section: target, slide: null, el: null } : null;
    const el = typeof target === 'string' ? byId(target) : target;
    const section = el ? sections.findIndex(s => s.contains(el)) : -1;
    if (!el || section < 0) return null;
    const sl = strips[section], slide = sl ? sl.slides.findIndex(s => s.contains(el)) : -1;
    const whole = el === sections[section] || (!!sl && (el === sl.box || sl.slides.includes(el as HTMLElement)));
    return { section, slide: slide < 0 ? null : slide, el: whole ? null : el };
  };
  const go = (h: Hit, trigger: Trigger, instant = false) => move(h.section, { trigger, instant, el: h.el, slide: h.slide });

  // ---- input ----------------------------------------------------------------------------------------------------

  const ignored = (t: EventTarget | null) =>
    (t instanceof Element && !!t.closest(o.ignore ? `[data-slider-native],${o.ignore}` : '[data-slider-native]')) || !!document.querySelector(modal);

  const onWheel = (e: WheelEvent) => {
    if (!on || !sections.length || e.ctrlKey || e.defaultPrevented || ignored(e.target)) return; // ctrl+wheel is zoom
    const { dx, dy } = normalise(e);
    if (Math.abs(dx) > Math.abs(dy)) return wheelSlides(e, dx);
    if (!dy) return;
    const g = wheelY.push(dy, e.timeStamp, e.timeStamp - quietSince);
    const say = (decision: Decision) => o.debug?.({ t: e.timeStamp, source: 'wheel', axis: 'y', delta: dy, fresh: g.fresh, intent: g.intent, decision });
    if (g.fresh) { stream = 'idle'; yEdged = false; }
    if (gesture && e.timeStamp - gesture.t <= 60) gesture.sum += Math.abs(dy);
    if (moving) { stream = 'moved'; wheelY.hold(); e.preventDefault(); return say('busy'); }
    if (stream === 'moved' && !g.intent) { e.preventDefault(); return say('tail'); }
    if (scroller(e.target, 'y', g.dir, managed)) { stream = 'inner'; return say('native'); }
    e.preventDefault();
    if (canInner(g.dir)) { stream = 'inner'; innerTo(dy); return say('inner'); }
    if (stream === 'inner') return say('edge');
    if (!g.intent) return say('small');
    stream = 'moved';
    wheelY.hold();
    if (current + g.dir < 0 || current + g.dir >= sections.length) {
      if (!yEdged) { yEdged = true; edge(g.dir > 0 ? 'bottom' : 'top', 'wheel'); }
      return say('edge');
    }
    say('move');
    const base = timing().ms;
    void move(current + g.dir, { trigger: 'wheel' });
    strength(e.timeStamp, dy, base, ms => { run?.retime(ms); if (runDetail) runDetail.duration = Math.min(runDetail.duration, Math.round(ms)); });
  };
  /** L4: the move has started at full duration; after 60 ms the gesture's strength shortens it. */
  const strength = (t: number, delta: number, base: number, retime: (ms: number) => void) => {
    if (!(o.fast > 0) || !base) return;
    gesture = { t, sum: Math.abs(delta), base, retime };
    setTimeout(() => {
      if (!gesture) return;
      gesture.retime(gesture.base * (1 - o.fast * clamp((gesture.sum - 40) / 200, 0, 1)));
      gesture = null;
    }, 60);
  };
  const wheelSlides = (e: WheelEvent, dx: number) => {
    const sl = strips[current];
    if (!sl || scroller(e.target, 'x', Math.sign(dx), managed)) return; // nothing to slide: the browser's (back and forward swipes)
    const g = wheelX.push(dx, e.timeStamp, e.timeStamp - quietSince);
    const say = (decision: Decision) => o.debug?.({ t: e.timeStamp, source: 'wheel', axis: 'x', delta: dx, fresh: g.fresh, intent: g.intent, decision });
    if (g.fresh) { xStream = 'idle'; xEdged = false; }
    if (gesture && e.timeStamp - gesture.t <= 60) gesture.sum += Math.abs(dx);
    if (moving || sl.moving) { xStream = 'moved'; wheelX.hold(); e.preventDefault(); return say('busy'); }
    if (xStream === 'moved' && !g.intent) { e.preventDefault(); return say('tail'); }
    const to = sl.index + g.dir;
    if (to < 0 || to >= sl.slides.length) {
      if (!xEdged && g.intent) { xEdged = true; edge(g.dir > 0 ? 'right' : 'left', 'wheel', sl.box); }
      return say('edge');
    }
    e.preventDefault();
    if (!g.intent) return say('small');
    xStream = 'moved';
    wheelX.hold();
    say('move');
    const base = timing().ms;
    void sl.go(to, 'wheel');
    strength(e.timeStamp, dx, base, ms => sl.retime(ms));
  };

  const onKey = (e: KeyboardEvent) => {
    if (!on || !sections.length || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return; // K2
    const k = e.key, t = e.target instanceof Element ? e.target : html;
    if (ignored(t) || ownsKey(t, k) || (e.shiftKey && k !== ' ')) return; // K3
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      const sl = strips[current], d = k === 'ArrowRight' ? 1 : -1;
      if (!sl || scroller(t, 'x', d, managed)) return; // no slides here, or a focused scroller takes it (K4)
      e.preventDefault();
      if (moving || sl.moving) return;
      if (sl.index + d < 0 || sl.index + d >= sl.slides.length) { if (!e.repeat) edge(d > 0 ? 'right' : 'left', 'key', sl.box); return; }
      void sl.go(sl.index + d, 'key');
      return;
    }
    if (k === 'Home' || k === 'End') {
      e.preventDefault();
      // Home is the page's top, End its bottom: the first section's start, the last one's end
      if (!moving) void (k === 'Home' ? move(0, { trigger: 'key', y: range(0).start }) : move(sections.length - 1, { trigger: 'key', y: range(sections.length - 1).end }));
      return;
    }
    const d = k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey) ? 1 : k === 'ArrowUp' || k === 'PageUp' || k === ' ' ? -1 : 0;
    if (!d || scroller(t, 'y', d, managed)) return; // K4
    e.preventDefault();
    if (moving) return; // K1: repeats during a move are dropped
    if (canInner(d)) return innerTo(d * (k.startsWith('Arrow') ? LINE : vh() * 0.875)); // K5
    if (e.repeat && range(current).tall) return; // K5: at a tall section's edge only a new press moves on
    if (current + d < 0 || current + d >= sections.length) { if (!e.repeat) edge(d > 0 ? 'bottom' : 'top', 'key'); return; }
    void move(current + d, { trigger: 'key' });
  };

  const onTouchStart = (e: TouchEvent) => {
    const p = e.touches[0], zoomed = (visualViewport?.scale ?? 1) > 1.01; // pinched in: one finger pans the zoomed view
    touch = on && sections.length && e.touches.length === 1 && !zoomed && !ignored(e.target)
      ? { x: p.clientX, y: p.clientY, t: e.timeStamp, axis: 'y', mode: null, done: false, from: 0, samples: [] } : null;
    if (touch) stopInner(); // a finger on the glass stops a glide
    if (touch && o.drag) dragger.start(p.clientX, p.clientY, e.timeStamp);
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!on || !touch) return;
    if (e.touches.length !== 1) { touch = null; dragger.cancel(); return; } // pinch
    if (o.drag) {
      const p = e.touches[0];
      if (dragger.follow(p.clientX, p.clientY, e.timeStamp, e.target)) { if (e.cancelable) e.preventDefault(); }
      else touch = null;
      return;
    }
    const p = e.touches[0], dx = p.clientX - touch.x, dy = p.clientY - touch.y;
    if (!touch.mode) {
      if (!dx && !dy) return;
      const axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y', dir = -Math.sign(axis === 'y' ? dy : dx);
      touch.axis = axis;
      touch.mode = scroller(e.target, axis, dir, managed) ? 'native'
        : axis === 'y' ? (canInner(dir) ? 'inner' : 'page')
        : strips[current] ? 'slide' : 'native';
      if (touch.mode === 'inner') { stopMove?.(); touch.from = own.at(); }
      if (touch.mode === 'native' || touch.mode === 'inner') o.debug?.({ t: e.timeStamp, source: 'touch', axis, delta: dir, fresh: true, intent: true, decision: touch.mode });
    }
    if (touch.mode === 'native') return;
    if (e.cancelable) e.preventDefault();
    if (touch.mode === 'inner') {
      // the finger moves the page 1:1, as far as the section's ends; the next screen takes a new swipe (as the wheel, R3)
      const r = range(current);
      touch.samples.push([e.timeStamp, p.clientY]);
      while (touch.samples.length > 2 && e.timeStamp - touch.samples[0][0] > 100) touch.samples.shift();
      setY(clamp(touch.from - dy, r.start, r.end));
      return;
    }
    if (touch.done || moving) return;
    const dist = -(touch.axis === 'y' ? dy : dx), span = touch.axis === 'y' ? vh() : html.clientWidth;
    if (Math.abs(dist) < span * o.touchThreshold) return;
    touch.done = true;
    const d = Math.sign(dist), sl = strips[current];
    // L4: the swipe's speed when it crossed the threshold
    const base = timing().ms, v = Math.abs(dist) / Math.max(1, e.timeStamp - touch.t);
    const ms = base * (1 - (o.fast || 0) * clamp((v - 0.3) / 1.2, 0, 1));
    o.debug?.({ t: e.timeStamp, source: 'touch', axis: touch.axis, delta: dist, fresh: true, intent: true, decision: 'move' });
    if (touch.mode === 'page') {
      if (current + d < 0 || current + d >= sections.length) edge(d > 0 ? 'bottom' : 'top', 'touch');
      else void move(current + d, { trigger: 'touch', ms });
    } else if (sl && !sl.moving) {
      if (sl.index + d < 0 || sl.index + d >= sl.slides.length) edge(d > 0 ? 'right' : 'left', 'touch', sl.box);
      else void sl.go(sl.index + d, 'touch', false, ms);
    }
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (e.touches.length) return;
    if (touch && o.drag) dragger.end(e.timeStamp);
    const t = touch;
    touch = null;
    if (t?.mode === 'inner') {
      // let go while moving: glide on, as far as the speed of the last 100 ms carries (the drag's glide)
      const v = speed(t.samples, e.timeStamp);
      if (Math.abs(v) > 0.05 && canInner(Math.sign(v))) innerTo(v * 300);
      else offset = own.at() - range(current).start;
    }
  };

  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !(e.target instanceof Element)) return;
    const to = e.target.closest<HTMLElement>('[data-slider-to]');
    const a = to ? null : e.target.closest('a[href]');
    if (!to && !(on && a instanceof HTMLAnchorElement && samePage(a))) return; // while off, plain links are the browser's
    const h = resolve(to ? to.dataset.sliderTo! : (a as HTMLAnchorElement).hash);
    if (!h) return;
    e.preventDefault();
    void go(h, 'link');
  };
  const onFocus = (e: FocusEvent) => {
    if (!on || selfFocus || !(e.target instanceof Element)) return;
    const h = resolve(e.target);
    if (!h) return;
    // a frame later, after the browser's own focus scroll (A5, K7)
    requestAnimationFrame(() => {
      if (!on || moving) return;
      const sl = strips[h.section];
      if (h.section !== current) void go(h, 'focus');
      else if (sl && h.slide != null && h.slide !== sl.index) void sl.go(h.slide, 'focus');
    });
  };
  const onHash = () => {
    if (!on) return;
    const h = resolve(location.hash || 0);
    if (h) void go(h, 'hash');
  };

  // ---- scroll we did not make, resize ---------------------------------------------------------------------------

  const onAnyScroll = () => prog?.schedule(); // the page or a strip: progress values follow (L1)
  const onScroll = () => {
    if (!on) {
      if (!trackRaf) trackRaf = requestAnimationFrame(() => { trackRaf = 0; if (!on && sections.length) shift(atCenter(), 'scroll'); });
      return;
    }
    if (own.ours()) return; // our own frame, perhaps reported late
    own.clear();
    if (moving) stopMove?.(); // someone else scrolls (scrollbar, find in page): let go (F13)
    if (inner) stopInner();
    if (!o.settle) loose = true;
    clearTimeout(settleTimer);
    if (!hasScrollEnd()) settleTimer = window.setTimeout(settle, 150);
  };
  /** After a scroll we did not make: update the current section, and settle onto it unless we are inside a tall one (R3). */
  const settle = () => {
    if (!on || moving || inner || touch || dragger.active || resizing || !sections.length || hashPending()) return;
    const y = own.at(), n = nearest(y);
    shift(n, 'settle');
    const r = range(n), dest = clamp(y, r.start, r.end);
    loose = !o.settle && Math.abs(dest - y) > 1;
    offset = dest - r.start;
    if (o.settle && Math.abs(dest - y) > 1) void move(n, { trigger: 'settle', y: dest });
  };
  // a frame later, so a ResizeObserver for the same layout change has spoken first
  const onScrollEnd = () => requestAnimationFrame(settle);
  const onResize = () => { resizing = true; clearTimeout(resizeTimer); resizeTimer = window.setTimeout(realign, 100); };
  const realign = () => {
    resizing = false;
    measure();
    prog?.schedule();
    const [w, h] = [innerWidth, innerHeight];
    // a phone's URL bar showing or hiding changes only the height, and only a little (R2)
    const bar = coarse.matches && w === size[0] && h !== size[1] && Math.abs(h - size[1]) < h * 0.15;
    size = [w, h];
    if (!on || moving || inner || bar || loose || !sections.length) return;
    const r = range(current), y = own.at(), dest = clamp(r.start + offset, r.start, r.end);
    if (Math.abs(dest - y) > 0.5) setY(dest);
    strips.forEach(s => s?.realign());
  };
  // a ResizeObserver reports every element once when it starts watching: only a real change of size realigns
  const sizes = new WeakMap<Element, string>();
  const ro = new ResizeObserver(entries => {
    let changed = false;
    for (const e of entries) {
      const k = `${e.contentRect.width}x${e.contentRect.height}`;
      if (sizes.has(e.target) && sizes.get(e.target) !== k) changed = true;
      sizes.set(e.target, k);
    }
    if (changed) onResize();
  });

  // ---- follow the finger and the mouse (L5) ---------------------------------------------------------------------

  const dragger = drag({
    root,
    html,
    pointer: () => on && o.drag === 'pointer',
    current: () => current,
    count: () => sections.length,
    range,
    vh,
    strip: () => strips[current],
    setY,
    y: () => own.at(),
    stop: () => { stopMove?.(); stopInner(); },
    move: (to, ms, y) => void move(to, { trigger: 'drag', ms, y }),
    glide: delta => { if (canInner(Math.sign(delta))) innerTo(delta); },
    edge: (which, el) => edge(which, 'drag', el),
    base: () => timing().ms,
    fast: () => o.fast || 0,
    scroller: (t, axis, dir) => ignored(t) || !!scroller(t, axis, dir, managed),
    handle: t => !(t instanceof Element) || (!ignored(t) && !t.closest('input,textarea,select,button,label,summary,[contenteditable]:not([contenteditable="false"]),audio,video')
      && !scroller(t, 'y', 1, managed) && !scroller(t, 'y', -1, managed) && !scroller(t, 'x', 1, managed) && !scroller(t, 'x', -1, managed)),
    debug: (axis, delta, decision) => o.debug?.({ t: performance.now(), source: 'drag', axis, delta, fresh: true, intent: true, decision }),
  });

  // ---- lifecycle ------------------------------------------------------------------------------------------------

  const context = (i: number): StripContext => ({
    section: i,
    sectionElement: sections[i],
    on: () => on,
    settle: () => o.settle,
    timing,
    emit: (type, d, cancelable) => emit(type, d, cancelable),
    arrived: () => { quietSince = performance.now(); if (i === current) writeHash(); },
    focus,
    progress: p => prog?.move(p),
  });
  const refresh = () => {
    strips.forEach(s => s?.destroy());
    links.forEach(([el]) => el.removeAttribute('aria-current'));
    sections = Array.from(root.querySelectorAll<HTMLElement>(o.sections));
    strips = sections.map((s, i) => { const box = s.querySelector<HTMLElement>(o.slides); return box ? strip(box, context(i)) : null; });
    managed = new Set(strips.flatMap(s => (s ? [s.box] : [])));
    links = Array.from(document.querySelectorAll<HTMLElement>('[data-slider-to],a[href^="#"]'))
      .map((el): [HTMLElement, string] => [el, el.dataset.sliderTo ?? (el instanceof HTMLAnchorElement ? decode(el.hash.slice(1)) : '')])
      .filter(([, id]) => !!id && sections.some(s => s.id === id));
    ro.disconnect();
    ro.observe(root);
    sections.forEach(s => ro.observe(s));
    current = clamp(current, 0, Math.max(0, sections.length - 1));
    measure();
    restyle();
    if (sections.length) mark(on ? nearest() : atCenter());
    prog?.schedule();
  };
  /** Progress values on or off with the option (L1). */
  const progressOption = () => {
    if (o.progress && !prog) prog = progress(html, { sections: () => sections, strips: () => strips, range, vh, maxY });
    else if (!o.progress && prog) { prog.clear(); prog = null; }
  };
  /** On or off, from `when` and disable(). On: our inline styles, aligned to the nearest section. Off: the browser's, tracking only. */
  const update = () => {
    const want = !dead && !off && when.matches;
    if (want === on && html.hasAttribute('data-slider')) return;
    on = want;
    stopMove?.();
    stopInner();
    touch = null;
    restyle();
    html.setAttribute('data-slider', on ? 'on' : 'off');
    if (sections.length) {
      const n = on ? nearest() : atCenter();
      mark(n);
      if (on) {
        const r = range(n), y = own.at(), dest = clamp(y, r.start, r.end);
        if (Math.abs(dest - y) > 0.5) setY(dest);
        strips.forEach(s => s?.realign());
      }
    }
    emit('slider:toggle', { enabled: on });
  };

  const listeners: [EventTarget, string, EventListener, AddEventListenerOptions?][] = [
    [window, 'wheel', onWheel as EventListener, { passive: false }],
    [window, 'keydown', onKey as EventListener],
    [window, 'touchstart', onTouchStart as EventListener, { passive: true }],
    [window, 'touchmove', onTouchMove as EventListener, { passive: false }],
    [window, 'touchend', onTouchEnd as EventListener, { passive: true }],
    [window, 'touchcancel', onTouchEnd as EventListener, { passive: true }],
    [document, 'click', onClick as EventListener],
    [document, 'focusin', onFocus as EventListener],
    [window, 'scroll', onScroll, { passive: true }],
    [window, 'scroll', onAnyScroll, { capture: true, passive: true }],
    [window, 'scrollend', onScrollEnd],
    [window, 'resize', onResize],
    [window, 'hashchange', onHash],
  ];

  // a hash on load: jump now, and again on load, because the browser scrolls to the fragment itself after scripts ran
  const initial = location.hash;
  // until the page has loaded, the browser may still scroll to the fragment: nothing settles in between
  const hashPending = () => !!initial && !userMoved && document.readyState !== 'complete';
  const toHash = () => {
    const h = on && !userMoved && initial ? resolve(initial) : null;
    if (h) void go(h, 'hash', true);
  };
  const onLoad = () => requestAnimationFrame(toHash);
  progressOption();
  refresh();
  update();
  toHash();
  if (document.readyState !== 'complete') addEventListener('load', onLoad, { once: true });
  listeners.forEach(([t, type, fn, opt]) => t.addEventListener(type, fn, opt));
  when.addEventListener('change', update);

  const destroy = () => {
    if (dead) return;
    dead = true;
    stopMove?.();
    stopInner();
    cancelAnimationFrame(trackRaf);
    clearTimeout(settleTimer);
    clearTimeout(resizeTimer);
    listeners.forEach(([t, type, fn, opt]) => t.removeEventListener(type, fn, opt));
    removeEventListener('load', onLoad);
    when.removeEventListener('change', update);
    ro.disconnect();
    dragger.destroy();
    prog?.clear();
    edgeTimers.forEach((t, el) => { clearTimeout(t); el.removeAttribute('data-slider-edge'); });
    strips.forEach(s => s?.destroy());
    on = false;
    restyle();
    ['data-slider', 'data-slider-moving', 'data-slider-direction', 'data-slider-dragging'].forEach(a => html.removeAttribute(a));
    sections.forEach(s => { s.removeAttribute('data-slider-current'); s.removeAttribute('data-slider-seen'); });
    links.forEach(([el]) => el.removeAttribute('aria-current'));
    tabbed.forEach(el => el.removeAttribute('tabindex'));
  };

  const none = () => Promise.resolve(false);
  return {
    get enabled() { return on; },
    get moving() { return moving || strips.some(s => s?.moving); },
    get current() { return current; },
    get sections() { return sections; },
    slide: (i = current) => strips[i]?.index ?? 0,
    next: () => { if (current + 1 >= sections.length) { edge('bottom', 'api'); return none(); } return move(current + 1, { trigger: 'api' }); },
    prev: () => { if (current - 1 < 0) { edge('top', 'api'); return none(); } return move(current - 1, { trigger: 'api' }); },
    goTo(target, opt = {}) {
      const h = resolve(target);
      return h ? move(h.section, { trigger: 'api', instant: opt.instant, el: h.el, slide: opt.slide ?? h.slide }) : none();
    },
    nextSlide: () => { const sl = strips[current]; return sl ? sl.go(sl.index + 1, 'api') : none(); },
    prevSlide: () => { const sl = strips[current]; return sl ? sl.go(sl.index - 1, 'api') : none(); },
    goToSlide(i, opt = {}) {
      const s = opt.section ?? current;
      if (!strips[s]) return none();
      return s === current ? strips[s]!.go(i, 'api', opt.instant) : move(s, { trigger: 'api', slide: i, instant: opt.instant });
    },
    set(next) {
      o = withDefaults({ ...o, ...next });
      wheelY.gap = wheelX.gap = o.gestureGap;
      wheelY.minDelta = wheelX.minDelta = o.minDelta;
      if ('when' in next) {
        when.removeEventListener('change', update);
        when = matchMedia(o.when);
        when.addEventListener('change', update);
      }
      if ('sections' in next || 'slides' in next) refresh();
      progressOption();
      update();
    },
    enable() { off = false; update(); },
    disable() { off = true; update(); },
    refresh,
    destroy,
  };
}
