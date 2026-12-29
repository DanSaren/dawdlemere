/**
 * Paints every picture in the game from the drawings in this folder:
 *   npm run art              writes the atlas
 *   npm run art -- sheet x4  also writes an enlarged contact sheet to look at
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { appIcon, toSvg } from './appicon.ts';
import { METALS, R } from './palette.ts';
import { encodePng } from './png.ts';
import { ROOMS } from './rooms/maps.ts';
import { paintRoom, type Spots } from './rooms/paint.ts';
import { frames, GLYPHS } from './sprites/glyphs.ts';
import { sprites } from './sprites/index.ts';
import { Surface } from './surface.ts';
import { CLOUDS, MAP_H, MAP_W, NAMES, PLACES, paintWorld } from './world.ts';

const ASSETS = new URL('../../src/assets/', import.meta.url);
type Entry = { name: string; frames: Surface[] };

/** Shelf packing: tallest first, frames of one sprite side by side. */
function pack(entries: Entry[], width: number): { atlas: Surface; index: Record<string, number[]> } {
  const index: Record<string, number[]> = {};
  const placed: [Surface, number, number][] = [];
  let [x, y, shelf] = [0, 0, 0];
  for (const { name, frames } of [...entries].sort(
    (a, b) => (b.frames[0] as Surface).h - (a.frames[0] as Surface).h || (a.name < b.name ? -1 : 1),
  )) {
    const { w, h } = frames[0] as Surface;
    if (x + w * frames.length > width) [x, y, shelf] = [0, y + shelf + 1, 0];
    index[name] = frames.length > 1 ? [x, y, w, h, frames.length] : [x, y, w, h];
    frames.forEach((f, i) => placed.push([f, x + i * w, y]));
    x += w * frames.length + 1;
    shelf = Math.max(shelf, h);
  }
  const atlas = new Surface(width, y + shelf);
  for (const [f, fx, fy] of placed) atlas.stamp(f, fx, fy);
  return { atlas, index };
}

export function enlarge(s: Surface, k: number, back = 0x6d8a55ff): Surface {
  return new Surface(s.w * k, s.h * k).fill((x, y) => s.get(Math.floor(x / k), Math.floor(y / k)) || back);
}

const entries: Entry[] = Object.entries(sprites).map(([name, s]) => ({ name, frames: Array.isArray(s) ? s : [s] }));
const { atlas, index } = pack(entries, 256);
mkdirSync(ASSETS, { recursive: true });
writeFileSync(new URL('atlas.png', ASSETS), encodePng(atlas.w, atlas.h, atlas.data));
const rows = Object.keys(index)
  .sort()
  .map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(index[k])}`);
writeFileSync(new URL('atlas.json', ASSETS), `{\n${rows.join(',\n')}\n}\n`);
console.log(`atlas ${atlas.w}x${atlas.h}, ${entries.length} sprites`);

mkdirSync(new URL('frames/', ASSETS), { recursive: true });
for (const [name, f] of Object.entries(frames)) writeFileSync(new URL(`frames/${name}.png`, ASSETS), encodePng(f.w, f.h, f.data));
const plain = (ramp: readonly number[]): number[] => ramp.map((c) => c >>> 8);
writeFileSync(
  new URL('ramps.json', ASSETS),
  `${JSON.stringify({ hood: plain(R.red), tunic: plain(R.violet), metals: METALS.map(plain), cloth: [R.leaf, R.blue, R.gold, R.teal, R.copper, R.pink].map(plain) })}\n`,
);
if (GLYPHS !== '0123456789.+KMBT') throw new Error('src/scene/atlas.ts expects other digits');

mkdirSync(new URL('rooms/', ASSETS), { recursive: true });
const places: Record<string, Spots> = {};
const pictures = Object.entries(ROOMS).map(([name, map], i) => {
  const { picture, spots } = paintRoom(map, i + 1);
  places[name] = spots;
  writeFileSync(new URL(`rooms/${name}.png`, ASSETS), encodePng(picture.w, picture.h, picture.data));
  return { name, picture };
});
const lines = Object.entries(places).map(([name, spots]) => `  ${JSON.stringify(name)}: ${JSON.stringify(spots)}`);
writeFileSync(new URL('rooms.json', ASSETS), `{\n${lines.join(',\n')}\n}\n`);
console.log(`${pictures.length} rooms`);

const world = paintWorld();
writeFileSync(new URL('world.png', ASSETS), encodePng(world.w, world.h, world.data));
writeFileSync(new URL('world.json', ASSETS), `${JSON.stringify({ size: [MAP_W, MAP_H], places: PLACES, clouds: CLOUDS, names: NAMES })}\n`);

const PUBLIC = new URL('../../public/', import.meta.url);
const face = appIcon();
writeFileSync(new URL('icon.svg', PUBLIC), toSvg(face));
for (const size of [192, 1024]) {
  // Whole steps only; what is left over at the edge repeats the last pixel.
  const k = Math.floor(size / face.w);
  const rim = Math.floor((size - k * face.w) / 2);
  const at = (v: number): number => Math.max(0, Math.min(face.w - 1, Math.floor((v - rim) / k)));
  const big = new Surface(size, size).fill((x, y) => face.get(at(x), at(y)));
  writeFileSync(new URL(`icon-${size}.png`, PUBLIC), encodePng(size, size, big.data));
}

const [mode, out, filter = ''] = process.argv.slice(2);
if (mode === 'sheet' && out) {
  const some = entries.filter((e) => new RegExp(filter).test(e.name));
  const big = enlarge(pack(some, 200).atlas, 5);
  writeFileSync(out, encodePng(big.w, big.h, big.data));
}
if (mode === 'world' && out) {
  const all = new Surface(MAP_W, MAP_H).stamp(world, 0, 0);
  for (const [name, [x, y]] of Object.entries(PLACES)) {
    const node =
      sprites[`node-${{ fiel: 'field', hall: 'dungeon', work: 'work', vill: 'village', farm: 'farm' }[name.slice(0, 4)] ?? ''}`] ??
      sprites['node-forge'];
    const mark = name === 'workshop' ? (sprites['node-forge'] as Surface) : (node as Surface);
    all.stamp(mark, Math.round(x - mark.w / 2), Math.round(y - mark.h / 2));
  }
  const big = enlarge(all, 4);
  writeFileSync(out, encodePng(big.w, big.h, big.data));
}
if (mode === 'rooms' && out) {
  const some = pictures.filter((p) => new RegExp(filter).test(p.name));
  const wall = new Surface(some.length > 1 ? 484 : 240, Math.ceil(some.length / 2) * 164);
  some.forEach(({ picture }, i) => wall.stamp(picture, (i % 2) * 244, Math.floor(i / 2) * 164));
  const big = enlarge(wall, some.length > 1 ? 3 : 5, 0x101010ff);
  writeFileSync(out, encodePng(big.w, big.h, big.data));
}
