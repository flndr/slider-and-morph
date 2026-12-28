/** Wheel normalisation, the gesture rule, and the question "does something else want this input?". */

/** px per line, when a wheel reports lines and for an arrow key inside a tall section */
export const LINE = 40;

/** Wheel deltas in px. Reads the deltas before deltaMode: Firefox then reports pixels instead of lines. Shift+wheel is horizontal. */
export function normalise(e: WheelEvent) {
  let dx = e.deltaX, dy = e.deltaY;
  const k = e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? window.innerHeight : 1;
  dx *= k;
  dy *= k;
  if (e.shiftKey && !dx) [dx, dy] = [dy, 0];
  return { dx, dy };
}

const mean = (a: number[], n: number) => {
  const s = a.slice(-n);
  return s.reduce((x, y) => x + y, 0) / s.length;
};

/**
 * One axis of wheel input, split into gestures. A gesture starts after a pause longer than `gap` or when the wheel
 * turns round; its first delta of at least `minDelta` is intent. Once it has moved, hold() it: from then on only two things
 * re-arm it. A new flick: the input fell to below 60 % of its peak and rose again to almost twice the low. Or an even wheel:
 * the last three deltas within 10 % of each other, each at least 3 × minDelta, and the page quiet for 200 ms since it arrived.
 * A trackpad's coasting tail only decays, so it never re-arms; a mouse wheel turned steadily walks screen by screen.
 */
export class WheelTracker {
  private hist: number[] = [];
  private last = -Infinity;
  private dir = 0;
  private held = false;
  private rising = true;
  private peak = 0;
  private trough = 0;
  constructor(public gap = 200, public minDelta = 4) {}

  /** This gesture moved (or met a move): its own continuation does not move again. */
  hold() {
    this.held = true;
    this.rising = true;
    this.peak = this.trough = this.hist.length ? mean(this.hist, 3) : 0;
  }

  /** `quiet`: ms since the last move arrived. */
  push(delta: number, t: number, quiet: number) {
    const dir = Math.sign(delta), a = Math.abs(delta);
    const fresh = t - this.last > this.gap || dir !== this.dir;
    this.last = t;
    this.dir = dir;
    if (fresh) { this.hist = []; this.held = false; }
    this.hist.push(a);
    if (this.hist.length > 30) this.hist.shift();
    if (!this.held) return { fresh, dir, intent: a >= this.minDelta };
    const s = mean(this.hist, 3);
    if (this.rising && s >= this.peak) this.peak = this.trough = s; // still the ramp of the flick that moved
    else { this.rising = false; this.trough = Math.min(this.trough, s); }
    const flick = !this.rising && this.trough < this.peak * 0.6 && s > this.trough * 1.8 && s >= this.minDelta;
    const last3 = this.hist.slice(-3), lo = Math.min(...last3), hi = Math.max(...last3);
    const even = last3.length === 3 && lo >= 3 * this.minDelta && hi <= lo * 1.1 && quiet >= 200;
    const intent = flick || even;
    if (intent) this.held = false;
    return { fresh, dir, intent };
  }
}

/** The nearest element from `from` up to the page that can still scroll along `axis` in direction `dir`; managed containers (our slides) do not count. */
export function scroller(from: EventTarget | null, axis: 'x' | 'y', dir: number, managed: Set<Element>): Element | null {
  const stop = document.body;
  for (let el = from instanceof Element ? from : null; el && el !== stop && el !== document.documentElement; el = el.parentElement) {
    if (managed.has(el)) continue;
    const y = axis === 'y';
    const size = y ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
    if (size < 1) continue;
    const ov = getComputedStyle(el)[y ? 'overflowY' : 'overflowX'];
    if (ov !== 'auto' && ov !== 'scroll') continue;
    const pos = Math.abs(y ? el.scrollTop : el.scrollLeft);
    if (dir > 0 ? pos < size - 1 : pos > 0.5) return el;
  }
  return null;
}

// these use every navigation key themselves
const OWNS_ALL = 'textarea,select,[contenteditable]:not([contenteditable="false"]),audio,video,input[type=range],input[type=number],'
  + '[role=strip],[role=spinbutton],[role=listbox],[role=combobox],[role=tablist],[role=menu],[role=menubar],'
  + '[role=radiogroup],[role=grid],[role=tree],[role=treegrid]';
const OWNS_SPACE = 'button,summary,[role=button],[role=checkbox],[role=switch],[role=option],[role=tab],[role=menuitem]';
const PRESS_ONLY = ['checkbox', 'button', 'submit', 'reset', 'file', 'color', 'image'];

/**
 * True when the focused element uses this key itself (K3). A one-line text field keeps the caret keys and Space but not
 * PageUp/PageDown, which the browser would otherwise turn into a page scroll; checkboxes and buttons keep only Space.
 */
export function ownsKey(t: Element, key: string) {
  if (t.closest(OWNS_ALL)) return true;
  const input = t.closest('input');
  if (input) {
    if (input.type === 'radio') return key.startsWith('Arrow') || key === ' ';
    if (PRESS_ONLY.includes(input.type)) return key === ' ';
    return key !== 'PageUp' && key !== 'PageDown';
  }
  return key === ' ' && !!t.closest(OWNS_SPACE);
}

/** Safari before 26 has no scrollend; there an idle timer stands in. */
export const hasScrollEnd = () => 'onscrollend' in window;

/** True for a link to a place on this very page. */
export function samePage(a: HTMLAnchorElement) {
  return !!a.hash && a.origin === location.origin && a.pathname === location.pathname && a.search === location.search
    && (!a.target || a.target === '_self') && !a.hasAttribute('download');
}

/**
 * The speed at let-go, in px/ms along the scroll (a finger moving up scrolls down: positive), from the samples of the last
 * 100 ms and the one before them, so sparse events still give a speed. A finger that rested 100 ms before lifting: 0.
 */
export function speed(samples: [number, number][], end: number): number {
  const k = samples.findIndex(([at]) => end - at <= 100);
  if (k < 0) return 0;
  const a = samples[Math.max(0, k - 1)], b = samples[samples.length - 1];
  return a === b ? 0 : -(b[1] - a[1]) / Math.max(1, b[0] - a[0]);
}
