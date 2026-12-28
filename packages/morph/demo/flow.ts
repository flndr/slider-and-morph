/**
 * How a project works, as boxes and lines (content.ts has the data). A copy of packages/slider/demo/flow.ts: this package
 * imports nothing from there. Pure: it runs in the build (vite.config.ts renders the pages).
 */
export interface Drawing {
  nodes: Record<string, [number, number, number, number, string, string]>;
  edges: { from: string; to: string; side: string; via?: [number, number][]; dashed?: number; label?: string; main?: number }[];
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The drawing as SVG, named after its boxes. */
export const flow = (d: Drawing) => {
  const at = (n: string, side: string): [number, number] => {
    const [x, y, w, h] = d.nodes[n];
    return side === 'r' ? [x + w, y + h / 2] : side === 'l' ? [x, y + h / 2] : side === 'b' ? [x + w / 2, y + h] : [x + w / 2, y];
  };
  const boxes = Object.values(d.nodes).map(([x, y, w, h, label, sub], i) => `
    <g style="--i: ${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" pathLength="1"/>
      <text x="${x + w / 2}" y="${y + h / 2 + (sub ? -0.6 : 0.9)}">${esc(label)}</text>${sub ? `<text class="sub" x="${x + w / 2}" y="${y + h / 2 + 2.4}">${esc(sub)}</text>` : ''}</g>`).join('');
  const lines = d.edges.map((e, i) => {
    const pts = [at(e.from, e.side[0]), ...(e.via ?? []), at(e.to, e.side[1])];
    const mid = pts[Math.floor(pts.length / 2)];
    return `<polyline class="${e.dashed ? 'dashed' : ''}" style="--i: ${i + 2}" points="${pts.map(p => p.join(',')).join(' ')}" pathLength="1"/>${e.label ? `<text class="sub" x="${mid[0] + 1}" y="${mid[1] - 1}">${esc(e.label)}</text>` : ''}`;
  }).join('');
  const names = Object.values(d.nodes).map(n => n[4]).join(', ');
  return `<svg class="flow" viewBox="0 0 100 46" role="img" aria-label="${esc(names)}">${lines}${boxes}</svg>`;
};
