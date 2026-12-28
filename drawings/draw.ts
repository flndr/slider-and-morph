/**
 * The pen the demos' pictures are drawn with (projects.ts): SVG as strings, no DOM, so a build can render it into a page.
 * No ids, clip paths or gradients by reference: the same drawing sits on one page several times (a tile, a Cover, a
 * Porthole), and ids would clash. Clipping is a nested <svg>. `currentColor` is the ink of the window a mark is in, ACCENT
 * the project's colour (the `c-…` class around the drawing), ON the ink that reads on it.
 */
export const ACCENT = 'var(--bg)', ON = 'var(--fg)', INK = '#0a0a0a';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const n = (v: number) => String(Math.round(v * 10) / 10);

interface Paint { f?: string; o?: number; stroke?: string; sw?: number; dash?: string }
const paint = ({ f, o, stroke, sw, dash }: Paint) =>
  ` fill="${f ?? 'none'}"${o != null ? ` opacity="${o}"` : ''}${stroke ? ` stroke="${stroke}" stroke-width="${sw ?? 1}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}`;

/** A filled rectangle; ink unless told otherwise. */
export const rect = (x: number, y: number, w: number, h: number, p: Paint = {}) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${paint({ f: 'currentColor', ...p })}/>`;
/** A box of hairlines, on the half pixel. */
export const box = (x: number, y: number, w: number, h: number, o = 0.25) =>
  `<rect class="hair" x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${n(w)}" height="${n(h)}"${paint({ stroke: 'currentColor', o })}/>`;
/** A hairline, on the half pixel. */
export const line = (x1: number, y1: number, x2: number, y2: number, o = 0.18, dash?: string) =>
  `<path class="hair" d="M${n(x1 + 0.5)} ${n(y1 + 0.5)}L${n(x2 + 0.5)} ${n(y2 + 0.5)}"${paint({ stroke: 'currentColor', o, dash })}/>`;
export const path = (d: string, p: Paint) => `<path d="${d}"${paint(p)}/>`;
export const circle = (x: number, y: number, r: number, p: Paint = {}) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}"${paint({ f: 'currentColor', ...p })}/>`;

interface Type { s?: number; w?: number; a?: 'middle' | 'end'; o?: number; f?: string; m?: boolean }
/** Text; `m`: in mono, for what a system wrote. */
export const text = (x: number, y: number, s: string, { s: size = 11, w, a, o, f = 'currentColor', m }: Type = {}) =>
  `<text${m ? ' class="m"' : ''} x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${f}"${w ? ` font-weight="${w}"` : ''}${a ? ` text-anchor="${a}"` : ''}${o != null ? ` opacity="${o}"` : ''}>${esc(s)}</text>`;

/** A curve through points (Catmull-Rom as Béziers), open or closed. */
export const curve = (pts: [number, number][], closed = false) => {
  const at = (i: number) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]);
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return closed ? `${d}Z` : d;
};
export const poly = (pts: [number, number][]) => `M${pts.map(p => p.map(n).join(' ')).join('L')}`;

/** Repeats a mark: `each(5, i => …)`. */
export const each = (count: number, mark: (i: number) => string) => Array.from({ length: count }, (_, i) => mark(i)).join('');
/** A number from 0 to 1 that is always the same for the same i, so every build draws the same picture. */
export const chance = (i: number, salt = 0) => { const v = Math.sin(i * 127.1 + salt * 311.7 + 1.3) * 43758.5453; return v - Math.floor(v); };

/** A part of a drawing cut off at its box, with its own origin. */
export const pane = (x: number, y: number, w: number, h: number, inside: string) => `<svg x="${x}" y="${y}" width="${w}" height="${h}">${inside}</svg>`;
export const move = (x: number, y: number, inside: string, scale = 1) => `<g transform="translate(${n(x)} ${n(y)})${scale !== 1 ? ` scale(${scale})` : ''}">${inside}</g>`;

export const BAR = 28;
/** An app's window: a bar with its name, square corners, white or black. The content starts under the bar. */
export const win = (w: number, h: number, name: string, content: string, dark = false) => `<g color="${dark ? '#fff' : INK}">
  ${rect(0, 0, w, h, { f: dark ? INK : '#fff' })}${pane(0, BAR, w, h - BAR, content)}
  ${each(3, i => box(10 + i * 11, 10, 7, 7, 0.55))}${text(w / 2, 18, name, { s: 10, m: true, a: 'middle', o: 0.7 })}${line(0, BAR - 1, w, BAR - 1, 0.25)}
</g>`;

/** The whole picture. `slice` fills its box and cuts what is too much; without a name it is decoration. */
export const svg = (w: number, h: number, name: string, inside: string, { cls = '', slice = false } = {}) =>
  `<svg class="drawing${cls ? ` ${cls}` : ''}" viewBox="0 0 ${w} ${h}"${slice ? ' preserveAspectRatio="xMidYMid slice"' : ''} ${name ? `role="img" aria-label="${esc(name)}"` : 'aria-hidden="true"'}>${inside}</svg>`;
