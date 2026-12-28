/**
 * Easing and a tween for Morph's transitions: the same as slider's (src/animate.ts there), kept as a copy so this
 * package imports nothing from it.
 */
export type Ease = (t: number) => number;

export const linear: Ease = t => t;

const KEYWORDS: Record<string, [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

/** cubic-bezier(x1, y1, x2, y2) as a function of progress, solved as the browsers do: Newton first, bisection if that stalls. */
export function bezier(x1: number, y1: number, x2: number, y2: number): Ease {
  if (x1 === y1 && x2 === y2) return linear;
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const slope = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const solve = (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x, d = slope(t);
      if (Math.abs(e) < 1e-6) return t;
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0; i < 40; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-6) break;
      if (x > v) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return t;
  };
  return x => (x <= 0 ? 0 : x >= 1 ? 1 : sy(solve(x)));
}

/** A CSS timing function (keyword or cubic-bezier()) as an Ease; null if it is neither. */
export function parseEasing(value: string): Ease | null {
  const v = value.trim().toLowerCase();
  if (KEYWORDS[v]) return bezier(...KEYWORDS[v]);
  const m = /^cubic-bezier\(([^)]+)\)$/.exec(v);
  if (!m) return null;
  const n = m[1].split(',').map(Number);
  const ok = n.length === 4 && n.every(Number.isFinite) && n[0] >= 0 && n[0] <= 1 && n[2] >= 0 && n[2] <= 1;
  return ok ? bezier(n[0], n[1], n[2], n[3]) : null;
}

/** "700ms" or "0.7s" in ms; null for anything else. */
export function parseDuration(value: string): number | null {
  const m = /^([\d.]+)(ms|s)$/.exec(value.trim());
  return m ? parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1) : null;
}

export interface Tween {
  stop(): void;
  /** Shortens the rest of the run (never lengthens): the position stays where it is, the remaining time shrinks (L4). */
  retime(ms: number): void;
}

/** Runs set() from `from` to `to` over `ms`. done(true) on arrival, done(false) when stopped. With ms 0 it arrives at once, synchronously. */
export function tween(from: number, to: number, ms: number, ease: Ease, set: (v: number) => void, done: (arrived: boolean) => void): Tween {
  let raf = 0, over = false, t0 = performance.now(), dur = ms;
  const end = (arrived: boolean) => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    done(arrived);
  };
  const frame = (now: number) => {
    const p = Math.min(1, Math.max(0, (now - t0) / dur));
    set(p >= 1 ? to : from + (to - from) * ease(p));
    if (p < 1) raf = requestAnimationFrame(frame);
    else end(true);
  };
  if (ms <= 0 || Math.abs(to - from) < 0.5) {
    set(to);
    end(true);
  } else raf = requestAnimationFrame(frame);
  return {
    stop: () => end(false),
    retime(next) {
      if (over || next >= dur) return;
      const now = performance.now(), p = Math.min(1, (now - t0) / dur);
      dur = Math.max(1, next);
      t0 = now - p * dur;
    },
  };
}
