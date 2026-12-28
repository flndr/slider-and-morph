/**
 * CATALOGUE.md as a page (catalogue.html), rendered at build time by vite.config.ts. Pure strings, no DOM. A copy of
 * packages/slider/demo/catalogue-render.ts: this package imports nothing from there. Change both together.
 */
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A heading's anchor: lower case, words joined by hyphens (`Stage and Step` → `stage-and-step`). */
export const slug = (s: string) => s.toLowerCase().replace(/<[^>]+>|`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * CATALOGUE.md as a page (catalogue.html): headings with anchors, paragraphs, lists, numbered lists, tables, code blocks,
 * inline code, bold, links. `link` maps a Markdown link to the page's href, or null to show only its text.
 */
export function doc(md: string, link: (href: string) => string | null): string {
  const inline = (s: string) => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text: string, href: string) => { const h = link(href); return h ? `<a href="${h}">${text}</a>` : text; });
  const out: string[] = [];
  const lines = md.replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.startsWith('```')) {
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) code.push(lines[i]);
      i++;
      out.push(`<pre class="doc__code"><code>${esc(code.join('\n'))}</code></pre>`);
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length, text = inline(h[2]);
      out.push(`<h${level} id="${slug(h[2])}">${text}${level === 3 ? ` <a class="doc__anchor" href="#${slug(h[2])}" aria-label="Link to ${esc(h[2])}">#</a>` : ''}</h${level}>`);
      i++;
      continue;
    }
    if (line.startsWith('|')) {
      const rows: string[][] = [];
      for (; i < lines.length && lines[i].startsWith('|'); i++) rows.push(lines[i].split('|').slice(1, -1).map(c => c.trim()));
      const [head, , ...body] = rows;
      out.push(`<div class="doc__table"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    const list = /^(\d+\.|-)\s/.exec(line);
    if (list) {
      const ordered = list[1] !== '-', items: string[] = [];
      for (; i < lines.length && /^(\d+\.|-)\s/.test(lines[i]); i++) items.push(lines[i].replace(/^(\d+\.|-)\s/, ''));
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map(t => `<li>${inline(t)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    const para: string[] = [];
    for (; i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|\||(\d+\.|-)\s)/.test(lines[i]); i++) para.push(lines[i].trim());
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return out.join('\n');
}
