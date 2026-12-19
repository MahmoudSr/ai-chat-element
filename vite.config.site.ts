import { defineConfig } from 'vite';
import { resolve } from 'node:path';

/**
 * Builds the playground for GitHub Pages. scripts/assemble-pages.mjs then puts
 * it at /playground/ inside the docs site (npm run build:pages).
 *
 * Separate from vite.config.ts (the library build) so the two can never
 * interfere: that one emits a package into dist/, this one emits a website into
 * dist-site/. The examples import `../src/*.ts` directly, which the dev server
 * compiles on the fly — static hosting can't, hence this build step.
 */
export default defineConfig({
  // The site has its own domain, so it is served from the root. Must match
  // `base` in site/.vitepress/config.ts.
  base: '/',
  build: {
    outDir: 'dist-site',
    emptyOutDir: true,
    // Its own folder, so it can't collide with the docs site's assets/.
    assetsDir: 'playground/assets',
    rollupOptions: {
      input: {
        playground: resolve(import.meta.dirname, 'examples/playground.html'),
      },
    },
  },
});
