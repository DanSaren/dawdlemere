/**
 * Folds the game into one HTML file, dist/dawdlemere.html, that needs no
 * server at all: open it from disk, mail it, or drop it on any host.
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'vite';

await build({ mode: 'single', logLevel: 'warn' });
const dist = new URL('../dist/', import.meta.url);
const single = new URL('single/', dist);
const text = (path: string): string => readFileSync(new URL(path, single), 'utf8');
const page = text('index.html');
const script = /<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/.exec(page);
if (!script?.[1]) throw new Error('No script in the page');
const code = text(script[1]).replace(/<\/script/g, '<\\/script');
const icon = readFileSync(new URL('icon.svg', dist)).toString('base64');

const html = page
  .replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>\s*/g, '')
  .replace('./icon.svg', `data:image/svg+xml;base64,${icon}`)
  .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, path: string) => `<style>${text(path)}</style>`)
  .replace(script[0], '')
  // A function, because a "$&" inside the code must stay what it is.
  .replace('</body>', () => `<script type="module">${code}</script></body>`);

if (/(src|href)="\.\//.test(html)) throw new Error('Something in the page still points outside of it');
writeFileSync(new URL('dawdlemere.html', dist), html);
rmSync(single, { recursive: true });
console.log(`dist/dawdlemere.html ${(html.length / 1024).toFixed(0)} kB`);
