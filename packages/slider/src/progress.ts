/**
 * Progress values for CSS (L1). Every frame something scrolls, each section and slide gets `--slider-p`, where it is in screens
 * (0 aligned, −1 one screen below or to the right, +1 one screen above or to the left; a tall section is 0 all through its
 * range), and `--slider-d`, the same without the sign. A tall section also gets `--slider-in`, how far into it in screens (L6): 0 at
 * its top, (height − viewport) / viewport at its bottom. `<html>` gets `--slider-page`, how far down the page, and
 * `--slider-progress`, the running move's eased progress.
 */
import type { Strip } from './slides';

export interface ProgressContext {
  sections(): HTMLElement[];
  strips(): (Strip | null)[];
  range(i: number): { start: number; end: number; tall?: boolean };
  vh(): number;
  maxY(): number;
}

export interface Progress {
  /** Write on the next frame. */
  schedule(): void;
  /** The running move's eased progress, 0 → 1. */
  move(p: number): void;
  /** Remove every value written. */
  clear(): void;
}

const LIMIT = 3; // further than three screens away it no longer changes

export function progress(html: HTMLElement, ctx: ProgressContext): Progress {
  const last = new Map<HTMLElement, string>(), lastIn = new Map<HTMLElement, string>();
  let raf = 0;
  const put = (el: HTMLElement, p: number) => {
    const v = Math.max(-LIMIT, Math.min(LIMIT, p)).toFixed(4);
    if (last.get(el) === v) return;
    last.set(el, v);
    el.style.setProperty('--slider-p', v);
    el.style.setProperty('--slider-d', v.replace('-', ''));
  };
  /** How far into a tall section, in screens (L6); a section that is no longer tall loses it. */
  const putIn = (el: HTMLElement, screens: number | null) => {
    if (screens === null) {
      if (lastIn.delete(el)) el.style.removeProperty('--slider-in');
      return;
    }
    const v = screens.toFixed(4);
    if (lastIn.get(el) === v) return;
    lastIn.set(el, v);
    el.style.setProperty('--slider-in', v);
  };
  const write = () => {
    raf = 0;
    const y = scrollY, h = ctx.vh() || 1, max = ctx.maxY();
    ctx.sections().forEach((s, i) => {
      const r = ctx.range(i);
      put(s, y < r.start ? (y - r.start) / h : y > r.end ? (y - r.end) / h : 0);
      putIn(s, r.end > r.start ? (Math.min(r.end, Math.max(r.start, y)) - r.start) / h : null);
    });
    for (const sl of ctx.strips()) {
      if (!sl) continue;
      const w = sl.box.clientWidth || 1, x = sl.box.scrollLeft;
      sl.slides.forEach((el, i) => put(el, (x - sl.leftOf(i)) / w));
    }
    html.style.setProperty('--slider-page', (max ? Math.min(1, y / max) : 0).toFixed(4));
  };
  write();
  return {
    schedule() { if (!raf) raf = requestAnimationFrame(write); },
    move(p) { html.style.setProperty('--slider-progress', p.toFixed(4)); },
    clear() {
      cancelAnimationFrame(raf);
      raf = 0;
      for (const el of [...last.keys(), ...lastIn.keys(), html]) {
        for (const v of ['--slider-p', '--slider-d', '--slider-in', '--slider-page', '--slider-progress']) el.style.removeProperty(v);
        if (el.getAttribute('style') === '') el.removeAttribute('style');
      }
      last.clear();
      lastIn.clear();
    },
  };
}
