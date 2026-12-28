import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { doc } from './demo/catalogue-render';
import { screens } from './demo/projects-render';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const PAGES = ['index', 'basics', 'colors', 'progress', 'stack', 'depth', 'blend', 'feel', 'drag', 'compare', 'compare-panel', 'projects', 'indicators', 'viewport', 'safe', 'bars', 'card', 'catalogue'];

/** projects.html: one screen per invented project (demo/content.ts), its pictures as slides. */
const projects = (): Plugin => ({
  name: 'slider-projects',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, ctx) => (ctx.filename.endsWith('demo/projects.html') ? html.replace('<!-- projects -->', () => screens()) : html),
  },
});

/**
 * catalogue.html: CATALOGUE.md (the repository's root) as a page. Links into this demo become links here, links into the morph
 * demo (packages/morph/demo) go to that site, any other file stays text.
 */
function catalogue(): Plugin {
  let dev = false;
  const MORPH = { dev: 'http://127.0.0.1:4340/', build: '../morph/' }; // built, the morph's demos sit beside these (scripts/build-site.mjs)
  return {
    name: 'slider-catalogue',
    configResolved(c) { dev = c.command === 'serve'; },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!ctx.filename.endsWith('demo/catalogue.html')) return html;
        const md = readFileSync(here('../../CATALOGUE.md'), 'utf8');
        return html.replace('<!-- catalogue -->', doc(md, h => (h.startsWith('#') ? h
          : h.startsWith('packages/slider/demo/') ? `./${h.slice('packages/slider/demo/'.length)}`
          : h.startsWith('packages/morph/demo/') ? `${dev ? MORPH.dev : MORPH.build}${h.slice('packages/morph/demo/'.length)}`
          : null)));
      },
    },
  };
}

// The demo is the app (one page per feature); the library is imported from ../src as source.
export default defineConfig({
  root: 'demo',
  base: './',
  plugins: [projects(), catalogue()],
  build: {
    outDir: '../dist/demo',
    emptyOutDir: true,
    rollupOptions: { input: Object.fromEntries(PAGES.map(p => [p, here(`./demo/${p}.html`)])) },
  },
  server: { fs: { allow: [here('../..')] } }, // the workspace's root: its node_modules
});
