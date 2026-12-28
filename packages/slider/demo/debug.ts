/** The debug overlay: the last four seconds of wheel and touch input, one bar per event, coloured by what the library decided. */
import type { Decision, DebugInfo } from '../src/index';

const COLOURS: Record<Decision, string> = {
  move: '#d7f52a', inner: '#ffffff', native: '#7fb7ff', busy: 'rgba(255,255,255,.35)', tail: 'rgba(255,255,255,.2)', edge: '#ff8a3d', small: '#ff4d6d',
};
const SPAN = 4000; // ms on screen
const FULL = 240; // a |delta| this big fills half the height (square-root scale)

export function debugOverlay(box: HTMLElement, canvas: HTMLCanvasElement) {
  const events: (DebugInfo & { gap: number })[] = [];
  const bands: [number, number | null][] = [];
  let raf = 0;

  const draw = () => {
    raf = 0;
    if (box.hidden) return;
    const dpr = devicePixelRatio, w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const c = canvas.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const now = performance.now(), x = (t: number) => w - ((now - t) / SPAN) * w, mid = Math.round(h / 2), half = mid - 18;
    while (events.length && now - events[0].t > SPAN) events.shift();
    while (bands.length && bands[0][1] !== null && now - bands[0][1] > SPAN) bands.shift();

    c.fillStyle = 'rgba(215,245,42,.1)';
    for (const [a, b] of bands) { const x0 = Math.max(0, x(a)), x1 = x(b ?? now); if (x1 > 0) c.fillRect(x0, 0, x1 - x0, h); }
    c.fillStyle = 'rgba(255,255,255,.18)';
    c.fillRect(0, mid, w, 1);
    for (const e of events) {
      const ex = Math.round(x(e.t));
      if (e.fresh) { c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(ex, 0, 1, h); }
      const len = Math.max(1, Math.min(half, (Math.sqrt(Math.abs(e.delta)) / Math.sqrt(FULL)) * half));
      c.fillStyle = COLOURS[e.decision];
      // next (down, right) points up, previous points down; horizontal input is a hollow bar
      const y = e.delta > 0 ? mid - len : mid + 1;
      if (e.axis === 'x') { c.strokeStyle = COLOURS[e.decision]; c.strokeRect(ex - 1.5, y + 0.5, 3, len - 1); }
      else c.fillRect(ex - 1, y, 3, len);
    }
    const last = events[events.length - 1];
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.font = '12px "JetBrains Mono", monospace';
    c.fillText(last
      ? `${last.source} ${last.axis}  Δ ${last.delta.toFixed(1)}  gap ${Number.isFinite(last.gap) ? Math.round(last.gap) + ' ms' : '–'}  ${last.fresh ? 'fresh' : ''} ${last.intent ? 'intent' : ''}  → ${last.decision}`
      : 'waiting for wheel or touch input', 12, 16);
    if (events.length || bands.some(b => b[1] === null)) raf = requestAnimationFrame(draw);
  };
  const kick = () => { if (!raf && !box.hidden) raf = requestAnimationFrame(draw); };

  return {
    push: (info: DebugInfo) => {
      const prev = events[events.length - 1];
      events.push({ ...info, gap: prev ? info.t - prev.t : Infinity });
      kick();
    },
    moving: (on: boolean) => {
      const t = performance.now(), b = bands[bands.length - 1];
      if (on) bands.push([t, null]);
      else if (b && b[1] === null) b[1] = t;
      kick();
    },
    toggle: () => { box.hidden = !box.hidden; kick(); return !box.hidden; },
  };
}
