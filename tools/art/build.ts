/**
 * Paints every picture in the game from the drawings in this folder:
 *   npm run art              writes the atlas
 *   npm run art -- sheet x4  also writes an enlarged contact sheet to look at
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { appIcon, toSvg } from './appicon.ts';
import { METALS, R, type Ramp, tones } from './palette.ts';
import { encodePng } from './png.ts';
import { paintRooms } from './rooms/crew.ts';
import type { Spots } from './rooms/paint.ts';
import { SHADES, SUN, scenery } from './rooms/paint.ts';
import { frames, GLYPHS } from './sprites/glyphs.ts';
import { sprites } from './sprites/index.ts';
import { monsters } from './sprites/monsters.ts';
import { HANDS } from './sprites/poses.ts';
import { Surface } from './surface.ts';
import { paintWardrobe } from './wardrobe.ts';
import { CLOUDS, MAP_H, MAP_W, NAMES, PLACES, paintWorld } from './world.ts';

const ASSETS = new URL('../../src/assets/', import.meta.url);
type Entry = { name: string; frames: Surface[] };

/** Shelf packing: tallest first, frames of one sprite side by side. */
function pack(entries: Entry[], width: number): { atlas: Surface; index: Record<string, number[]> } {
  const index: Record<string, number[]> = {};
  const placed: [Surface, number, number][] = [];
  let [x, y, shelf] = [0, 0, 0];
  for (const { name, frames } of [...entries].sort(
    (a, b) => (b.frames[0] as Surface).ph - (a.frames[0] as Surface).ph || (a.name < b.name ? -1 : 1),
  )) {
    // Even places and sizes, so that a sheet enlarged by a half still falls on whole pixels.
    const [w, h] = [frames[0] as Surface].flatMap((f) => [f.pw + (f.pw % 2), f.ph + (f.ph % 2)]) as [number, number];
    if (x + w * frames.length > width) [x, y, shelf] = [0, y + shelf + 2, 0];
    index[name] = frames.length > 1 ? [x, y, w, h, frames.length] : [x, y, w, h];
    frames.forEach((f, i) => placed.push([f, x + i * w, y + h - f.ph]));
    x += w * frames.length + 2;
    shelf = Math.max(shelf, h);
  }
  const atlas = new Surface(width, y + shelf, 1);
  for (const [f, fx, fy] of placed) f.dots((px, py) => void atlas.dot(fx + px, fy + py, f.at(px, py)));
  return { atlas, index };
}

export function enlarge(s: Surface, k: number, back = 0x6d8a55ff): Surface {
  return new Surface(s.pw * k, s.ph * k, 1).dots((x, y) => s.at(Math.floor(x / k), Math.floor(y / k)) || back);
}

const entries: Entry[] = [...Object.entries(sprites), ...Object.entries(scenery())].map(([name, s]) => ({
  name,
  frames: Array.isArray(s) ? s : [s],
}));
// Signs shown at half size have a drawing of their own, made for sixteen pixels.
const SMALL = /^(sack|node-field|pet-.*)$/;
const small = (name: string, s: Surface): boolean => (s.w === 16 && s.h === 16) || SMALL.test(name) || name in monsters;
const signs: Entry[] = entries.flatMap(({ name, frames: [s] }) =>
  s?.again && small(name, s) ? [{ name: `small ${name}`, frames: [s.again(1)] }] : [],
);
const { atlas, index: all } = pack([...entries, ...signs], 512);
const index = Object.fromEntries(Object.entries(all).filter(([name]) => !name.startsWith('small ')));
const half = Object.fromEntries(Object.entries(all).flatMap(([name, box]) => (name.startsWith('small ') ? [[name.slice(6), box]] : [])));
mkdirSync(ASSETS, { recursive: true });
writeFileSync(new URL('atlas.png', ASSETS), encodePng(atlas.pw, atlas.ph, atlas.data));
const table = (boxes: Record<string, unknown>): string =>
  `{\n${Object.keys(boxes)
    .sort()
    .map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(boxes[k])}`)
    .join(',\n')}\n}\n`;
writeFileSync(new URL('atlas.json', ASSETS), table(index));
writeFileSync(new URL('small.json', ASSETS), table(half));
console.log(`atlas ${atlas.pw}x${atlas.ph}, ${entries.length} sprites`);

mkdirSync(new URL('frames/', ASSETS), { recursive: true });
for (const [name, f] of Object.entries(frames)) writeFileSync(new URL(`frames/${name}.png`, ASSETS), encodePng(f.pw, f.ph, f.data));
const plain = (colours: readonly number[]): number[] => colours.map((c) => c >>> 8);
const nine = (ramp: Ramp): number[] => plain(tones(ramp));
writeFileSync(
  new URL('ramps.json', ASSETS),
  `${JSON.stringify({ dye: nine(R.violet), metals: METALS.map(nine), cloth: [R.leaf, R.blue, R.gold, R.teal, R.copper, R.pink].map(nine) })}\n`,
);
if (GLYPHS !== '0123456789.+KMBT') throw new Error('src/scene/atlas.ts expects other digits');

const wardrobe = paintWardrobe();
writeFileSync(new URL('wardrobe.png', ASSETS), encodePng(wardrobe.sheet.pw, wardrobe.sheet.ph, wardrobe.sheet.data));
writeFileSync(new URL('wardrobe.json', ASSETS), `${JSON.stringify(wardrobe.index)}\n`);
console.log(`wardrobe ${wardrobe.sheet.pw}x${wardrobe.sheet.ph}, ${wardrobe.index.boxes.length} pieces`);

mkdirSync(new URL('rooms/', ASSETS), { recursive: true });
const pictures = await paintRooms();
const places: Record<string, Spots> = {};
for (const { name, picture, spots } of pictures) {
  places[name] = spots;
  writeFileSync(new URL(`rooms/${name}.png`, ASSETS), encodePng(picture.pw, picture.ph, picture.data));
}
const lines = Object.entries(places).map(([name, spots]) => `  ${JSON.stringify(name)}: ${JSON.stringify(spots)}`);
writeFileSync(new URL('rooms.json', ASSETS), `{\n${lines.join(',\n')}\n}\n`);
console.log(`${pictures.length} rooms`);

// How the light falls in each kind of place, for whoever walks through it.
writeFileSync(
  new URL('light.json', ASSETS),
  `${JSON.stringify({
    sun: SUN,
    shades: Object.fromEntries(
      Object.entries(SHADES).map(([look, { light, bounce, shadow, depth }]) => [look, [...plain([light, bounce, shadow]), depth]]),
    ),
    hands: HANDS,
  })}\n`,
);
const world = paintWorld();
writeFileSync(new URL('world.png', ASSETS), encodePng(world.pw, world.ph, world.data));
writeFileSync(new URL('world.json', ASSETS), `${JSON.stringify({ size: [MAP_W, MAP_H], places: PLACES, clouds: CLOUDS, names: NAMES })}\n`);

const PUBLIC = new URL('../../public/', import.meta.url);
const face = appIcon();
writeFileSync(new URL('icon.svg', PUBLIC), toSvg(face));
for (const size of [192, 1024]) {
  // Whole steps only; what is left over at the edge repeats the last pixel.
  const k = Math.floor(size / face.pw);
  const rim = Math.floor((size - k * face.pw) / 2);
  const at = (v: number): number => Math.max(0, Math.min(face.pw - 1, Math.floor((v - rim) / k)));
  const big = new Surface(size, size, 1).dots((x, y) => face.at(at(x), at(y)));
  writeFileSync(new URL(`icon-${size}.png`, PUBLIC), encodePng(size, size, big.data));
}

const [mode, out, filter = ''] = process.argv.slice(2);
if (mode === 'sheet' && out) {
  const some = entries.filter((e) => new RegExp(filter).test(e.name));
  const big = enlarge(pack(some, 400).atlas, 3);
  writeFileSync(out, encodePng(big.pw, big.ph, big.data));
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
  const big = enlarge(all, 2);
  writeFileSync(out, encodePng(big.pw, big.ph, big.data));
}
if (mode === 'rooms' && out) {
  const some = pictures.filter((p) => new RegExp(filter).test(p.name));
  const wall = new Surface(some.length > 1 ? 484 : 240, Math.ceil(some.length / 2) * 164);
  some.forEach(({ picture }, i) => wall.stamp(picture, (i % 2) * 244, Math.floor(i / 2) * 164));
  const big = enlarge(wall, some.length > 1 ? 1 : 2, 0x101010ff);
  writeFileSync(out, encodePng(big.pw, big.ph, big.data));
}
