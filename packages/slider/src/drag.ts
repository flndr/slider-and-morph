/**
 * Follow the finger, and the mouse (L5). While pressed, the page (or the strip) follows 1:1 as far as the neighbouring
 * screens; at the first and last it resists like a rubber band. On release it goes on when it passed a quarter of a screen
 * or was flicked faster than 0.4 px/ms, otherwise it goes back; inside a tall section it glides on. Touch comes in through
 * the core's touch handlers; the mouse uses Pointer Events here.
 */
import { bezier, clamp, tween, type Tween } from './animate';
import { speed } from './input';
import type { Strip } from './slides';
import type { EdgeDetail } from './types';

interface Range { start: number; end: number; tall: boolean }

export interface DragContext {
  root: HTMLElement;
  html: HTMLElement;
  /** Mouse dragging is on (`drag: 'pointer'` and the library has the input). */
  pointer(): boolean;
  current(): number;
  count(): number;
  range(i: number): Range;
  vh(): number;
  strip(): Strip | null;
  setY(y: number): void;
  /** Where the page is (the last place we put it, while iOS still reports an older one). */
  y(): number;
  /** Stop a running move or inner scroll: the finger grabbed the page. */
  stop(): void;
  /** Move to section `to` (to the current one: back to `y`) in `ms`. */
  move(to: number, ms: number, y?: number): void;
  /** Glide on inside a tall section. */
  glide(delta: number): void;
  edge(which: EdgeDetail['edge'], el?: HTMLElement): void;
  /** The full duration; 0 under reduced motion. */
  base(): number;
  fast(): number;
  /** Something under `t` scrolls that way itself. */
  scroller(t: EventTarget | null, axis: 'x' | 'y', dir: number): boolean;
  /** May a mouse drag start on `t` (not a field, a button, a native zone). */
  handle(t: EventTarget | null): boolean;
  debug(axis: 'x' | 'y', delta: number, decision: 'move' | 'native'): void;
}

export interface Drag {
  readonly active: boolean;
  start(x: number, y: number, t: number): void;
  /** False when the gesture is not ours: the browser should have it. */
  follow(x: number, y: number, t: number, target: EventTarget | null): boolean;
  end(t: number): void;
  cancel(): void;
  destroy(): void;
}

const SPRING = bezier(0.2, 0.7, 0.2, 1);

export function drag(ctx: DragContext): Drag {
  type State = {
    x0: number; y0: number; mode: 'page' | 'slide' | 'none' | null; axis: 'x' | 'y';
    i: number; from: number; samples: [number, number][]; over: number; sl: Strip | null;
    // measured once, when the drag starts: the rubber band shifts the layout it would otherwise be measured from
    lo: number; hi: number;
  };
  let s: State | null = null;
  const springs = new Map<HTMLElement, Tween>();
  const saved = new Map<HTMLElement, [string, string]>();

  // ---- rubber band: a translate on the root (page) or the strip, put back exactly afterwards ----
  const shift = (el: HTMLElement, axis: 'x' | 'y', v: number) => {
    if (!saved.has(el)) saved.set(el, [el.style.getPropertyValue('translate'), el.style.getPropertyPriority('translate')]);
    el.style.setProperty('translate', axis === 'y' ? `0 ${v}px` : `${v}px 0`);
  };
  const unshift = (el: HTMLElement) => {
    const v = saved.get(el);
    if (!v) return;
    v[0] ? el.style.setProperty('translate', v[0], v[1]) : el.style.removeProperty('translate');
    if (el.getAttribute('style') === '') el.removeAttribute('style');
    saved.delete(el);
  };
  const rubber = (d: number, span: number) => Math.sign(d) * Math.min(Math.abs(d) / 3, span * 0.15);
  const springBack = (el: HTMLElement, axis: 'x' | 'y', from: number) => {
    springs.get(el)?.stop();
    springs.set(el, tween(from, 0, ctx.base() ? 320 : 0, SPRING, v => shift(el, axis, v), () => { springs.delete(el); unshift(el); }));
  };

  /** Where moving up into section i lands: the bottom of a tall one. */
  const upTo = (i: number) => { const r = ctx.range(i); return r.tall ? r.end : r.start; };
  /** ms for the rest of the way: shorter for less distance left (at least 30 %) and for a faster release (L4). */
  const duration = (left: number, v: number) => {
    const base = ctx.base();
    return base * clamp(left, 0.3, 1) * (1 - ctx.fast() * clamp((Math.abs(v) - 0.3) / 1.2, 0, 1));
  };
  /** Release velocity in px/ms over the 100 ms before letting go, positive toward the next screen or slide. Held still: 0. */
  const velocity = (t: number) => (s ? speed(s.samples, t) : 0);

  const api: Drag = {
    get active() { return !!s && s.mode !== 'none' && s.mode !== null; },
    start(x, y) {
      s = { x0: x, y0: y, mode: null, axis: 'y', i: 0, from: 0, samples: [], over: 0, sl: null, lo: 0, hi: 0 };
    },
    follow(x, y, t, target) {
      if (!s) return false;
      const dx = x - s.x0, dy = y - s.y0;
      if (!s.mode) {
        if (!dx && !dy) return true;
        s.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        const dir = -Math.sign(s.axis === 'y' ? dy : dx);
        s.sl = ctx.strip();
        s.mode = ctx.scroller(target, s.axis, dir) ? 'none' : s.axis === 'x' ? (s.sl ? 'slide' : 'none') : 'page';
        if (s.mode === 'none') { ctx.debug(s.axis, dir, 'native'); return false; }
        s.i = ctx.current();
        if (s.mode === 'page') {
          ctx.stop();
          springs.get(ctx.root)?.stop();
          unshift(ctx.root);
          const n = ctx.count();
          s.from = ctx.y();
          s.lo = s.i > 0 ? upTo(s.i - 1) : ctx.range(0).start;
          s.hi = s.i < n - 1 ? ctx.range(s.i + 1).start : ctx.range(n - 1).end;
        } else {
          const sl = s.sl!, k = sl.index;
          sl.stop();
          springs.get(sl.box)?.stop();
          unshift(sl.box);
          s.from = sl.x();
          s.lo = sl.leftOf(Math.max(0, k - 1));
          s.hi = sl.leftOf(Math.min(sl.slides.length - 1, k + 1));
        }
      }
      if (s.mode === 'none') return false;
      s.samples.push([t, s.axis === 'y' ? y : x]);
      while (s.samples.length > 2 && t - s.samples[0][0] > 100) s.samples.shift();
      const { lo, hi } = s;
      if (s.mode === 'page') {
        const n = ctx.count(), raw = s.from - dy, vh = ctx.vh();
        ctx.setY(clamp(raw, lo, hi));
        s.over = raw < lo && s.i === 0 ? rubber(lo - raw, vh) : raw > hi && s.i === n - 1 ? -rubber(raw - hi, vh) : 0;
        if (s.over || saved.has(ctx.root)) shift(ctx.root, 'y', s.over);
      } else {
        const sl = s.sl!, w = sl.box.clientWidth, raw = s.from - dx, k = sl.index, last = sl.slides.length - 1;
        sl.setX(clamp(raw, lo, hi));
        s.over = raw < lo && k === 0 ? rubber(lo - raw, w) : raw > hi && k === last ? -rubber(raw - hi, w) : 0;
        if (s.over || saved.has(sl.box)) shift(sl.box, 'x', s.over);
      }
      return true;
    },
    end(t) {
      const st = s;
      if (!st || !st.mode || st.mode === 'none') { s = null; return; }
      const v = velocity(t);
      s = null;
      if (!st.over) unshift(st.mode === 'page' ? ctx.root : st.sl!.box); // pulled out and back in: nothing to spring
      if (st.mode === 'page') {
        if (st.over) {
          springBack(ctx.root, 'y', st.over);
          ctx.edge(st.over > 0 ? 'top' : 'bottom');
          return;
        }
        const y = ctx.y(), r = ctx.range(st.i), n = ctx.count(), vh = ctx.vh();
        if (r.tall && y >= r.start - 1 && y <= r.end + 1) { if (Math.abs(v) > 0.05) ctx.glide(v * 300); return; }
        const disp = y < r.start ? y - r.start : y - r.end; // below 0 toward the previous screen
        const on = Math.abs(disp) > vh * 0.25 || (Math.abs(v) > 0.4 && Math.sign(v) === Math.sign(disp));
        const to = on ? clamp(st.i + Math.sign(disp), 0, n - 1) : st.i;
        const dest = to === st.i ? (disp < 0 ? r.start : r.end) : to > st.i ? ctx.range(to).start : upTo(to);
        ctx.debug('y', disp, 'move');
        ctx.move(to, duration(Math.abs(dest - y) / vh, v), to === st.i ? dest : undefined);
      } else {
        const sl = st.sl!;
        if (st.over) {
          springBack(sl.box, 'x', st.over);
          ctx.edge(st.over > 0 ? 'left' : 'right', sl.box);
          return;
        }
        const x = sl.x(), w = sl.box.clientWidth || 1, k = sl.index, disp = x - sl.leftOf(k);
        const on = Math.abs(disp) > w * 0.25 || (Math.abs(v) > 0.4 && Math.sign(v) === Math.sign(disp));
        const to = on ? clamp(k + Math.sign(disp), 0, sl.slides.length - 1) : k;
        ctx.debug('x', disp, 'move');
        void sl.go(to, 'drag', false, duration(Math.abs(sl.leftOf(to) - x) / w, v));
      }
    },
    cancel() {
      if (s?.over) springBack(s.mode === 'slide' ? s.sl!.box : ctx.root, s.axis, s.over);
      s = null;
    },
    destroy() {
      api.cancel();
      press = null;
      springs.forEach(t => t.stop());
      [...saved.keys()].forEach(unshift);
      ctx.root.removeEventListener('pointerdown', onDown);
      ctx.root.removeEventListener('dragstart', onDragStart);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      endPress();
    },
  };

  // ---- the mouse ----
  let press: { id: number; x: number; y: number; started: boolean } | null = null;
  let select: [string, string] | null = null;
  const endPress = () => {
    ctx.html.removeAttribute('data-slider-dragging');
    if (select) {
      select[0] ? ctx.html.style.setProperty('user-select', select[0], select[1]) : ctx.html.style.removeProperty('user-select');
      if (ctx.html.getAttribute('style') === '') ctx.html.removeAttribute('style');
      select = null;
    }
  };
  const onDown = (e: PointerEvent) => {
    if (!ctx.pointer() || e.pointerType !== 'mouse' || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !ctx.handle(e.target)) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, started: false };
  };
  const onMove = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    if (!(e.buttons & 1)) { onUp(e); return; }
    if (!press.started) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5) return; // a click, not a drag yet
      press.started = true;
      try { ctx.root.setPointerCapture(e.pointerId); } catch { /* the pointer is gone */ }
      getSelection()?.removeAllRanges();
      select = [ctx.html.style.getPropertyValue('user-select'), ctx.html.style.getPropertyPriority('user-select')];
      ctx.html.style.setProperty('user-select', 'none');
      ctx.html.setAttribute('data-slider-dragging', '');
      api.start(press.x, press.y, e.timeStamp);
    }
    if (!api.follow(e.clientX, e.clientY, e.timeStamp, e.target)) { api.cancel(); press = null; endPress(); return; }
    e.preventDefault();
  };
  const onUp = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    const started = press.started;
    press = null;
    if (!started) return;
    api.end(e.timeStamp);
    endPress();
    // a drag is not a click: swallow the one the browser sends after it
    const swallow = (c: MouseEvent) => { c.preventDefault(); c.stopPropagation(); };
    addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', swallow, { capture: true }), 0);
  };
  // links and images would start the browser's own drag and drop
  const onDragStart = (e: DragEvent) => { if (press) e.preventDefault(); };

  ctx.root.addEventListener('pointerdown', onDown);
  ctx.root.addEventListener('dragstart', onDragStart);
  addEventListener('pointermove', onMove, { passive: false });
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  return api;
}
