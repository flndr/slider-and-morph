import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { doc } from './demo/catalogue-render';
import { PROJECTS } from './demo/content';
import * as R from './demo/render';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const PAGES = ['index', 'grid', 'strip', 'column', 'catalogue', ...PROJECTS.map(p => `work/${p.slug}`)];

/**
 * grid.html, strip.html and column.html get one tile per project (`<!-- tiles -->`); each work/<slug>.html the whole page: its
 * cover (the same markup as its tile), what the project is (demo/content.ts, invented; its pictures are drawn in
 * demo/pictures.ts), and a Porthole to the next project. Rendered here, so every page is a real page that works without the script.
 */
function pages(): Plugin {
  return {
    name: 'morph-pages',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const file = ctx.filename;
        const gal = /demo\/(grid|strip|column)\.html$/.exec(file), work = /demo\/work\/([a-z-]+)\.html$/.exec(file);
        if (!gal && !work) return html;
        const all = PROJECTS, n = all.length;
        if (gal) {
          const open = gal[1] === 'strip' ? 'dive' : 'lift';
          return html.replace('<!-- tiles -->', all.map((w, i) => R.tile(w, i, n, `work/${w.slug}.html`, open)).join(''));
        }
        const i = all.findIndex(w => w.slug === work![1]);
        if (i < 0) throw new Error(`no project ${work![1]}`);
        const w = all[i], k = (i + 1) % n;
        return html
          .replace(/<title>[^<]*<\/title>/, `<title>${R.esc(w.word)} · morph</title>`)
          .replace('<!-- page -->', R.page(w, i, n, { work: all[k], i: k, href: `${all[k].slug}.html` }));
      },
    },
  };
}

/**
 * catalogue.html: CATALOGUE.md (the repository's root) as a page, as on the slider demo. Links into this demo become links
 * here, links into the slider demo (packages/slider/demo) go to that site, any other file stays text.
 */
function catalogue(): Plugin {
  let dev = false;
  const SLIDER = { dev: 'http://127.0.0.1:4330/', build: '../slider/' }; // built, the slider's demos sit beside these (scripts/build-site.mjs)
  return {
    name: 'morph-catalogue',
    configResolved(c) { dev = c.command === 'serve'; },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!ctx.filename.endsWith('demo/catalogue.html')) return html;
        const md = readFileSync(here('../../CATALOGUE.md'), 'utf8');
        return html.replace('<!-- catalogue -->', () => doc(md, h => (h.startsWith('#') ? h
          : h.startsWith('packages/morph/demo/') ? `./${h.slice('packages/morph/demo/'.length)}`
          : h.startsWith('packages/slider/demo/') ? `${dev ? SLIDER.dev : SLIDER.build}${h.slice('packages/slider/demo/'.length)}`
          : null)));
      },
    },
  };
}

// The demo is the app; the library is imported from ../src as source.
export default defineConfig({
  root: 'demo',
  base: './',
  plugins: [pages(), catalogue()],
  build: {
    outDir: '../dist/demo',
    emptyOutDir: true,
    rollupOptions: { input: Object.fromEntries(PAGES.map(p => [p, here(`./demo/${p}.html`)])) },
  },
});
