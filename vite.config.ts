import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/** Writes the service worker with the exact list of built files, so the game works offline after one visit. */
function offline(): Plugin {
  return {
    name: 'dawdlemere-offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((f) => f !== 'index.html');
      const files = ['./', './icon.svg', './icon-192.png', './manifest.webmanifest', ...built.map((f) => `./${f}`)];
      const template = readFileSync(new URL('./src/platform/sw.js', import.meta.url), 'utf8');
      const hash = createHash('sha256').update(JSON.stringify(files)).update(version).digest('hex').slice(0, 10);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template.replace('__CACHE__', `dawdlemere-${hash}`).replace('__FILES__', JSON.stringify(files)),
      });
    },
  };
}

/**
 * `vite build` makes the site. `vite build --mode single` puts pictures and
 * fonts inside the code, from which tools/standalone.ts folds one single file.
 */
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    // Relative paths: the build works in any folder of any website.
    base: './',
    publicDir: single ? false : 'public',
    define: { __APP_VERSION__: JSON.stringify(version) },
    build: { target: 'es2022', outDir: single ? 'dist/single' : 'dist', assetsInlineLimit: single ? 1e8 : 0, modulePreload: false },
    plugins: single ? [] : [offline()],
    server: { port: 5174, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
    clearScreen: false,
  };
});
