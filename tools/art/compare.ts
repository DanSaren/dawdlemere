/** Shows sprites next to their coarse selves: node tools/art/compare.ts out.png 'regex' [zoom] */
import { writeFileSync } from 'node:fs';
import { encodePng } from './png.ts';
import { sprites } from './sprites/index.ts';
import { Surface } from './surface.ts';

const [out = 'compare.png', filter = '.', zoom = '3', coarse = 'yes'] = process.argv.slice(2);
const back = 0x7d9a62ff;
const k = Number(zoom);
const cells = Object.entries(sprites)
  .filter(([name]) => new RegExp(filter).test(name))
  .map(([, s]) => (Array.isArray(s) ? (s[0] as Surface) : s))
  .flatMap((s) => [...(coarse === 'yes' && s.again ? [s.again(1)] : []), s]);
const wide = 1200;
let [x, y, shelf] = [0, 0, 0];
const placed = cells.map((s) => {
  const z = (k * 2) / s.k;
  const [w, h] = [s.pw * z + 8, s.ph * z + 8];
  if (x + w > wide) [x, y, shelf] = [0, y + shelf, 0];
  const at = { s, z, x, y };
  x += w;
  shelf = Math.max(shelf, h);
  return at;
});
const sheet = new Surface(wide, y + shelf, 1).dots(() => back);
for (const p of placed)
  for (let j = 0; j < p.s.ph * p.z; j++)
    for (let i = 0; i < p.s.pw * p.z; i++) {
      const c = p.s.at(Math.floor(i / p.z), Math.floor(j / p.z));
      if (c & 255) sheet.dot(p.x + i + 4, p.y + j + 4, c);
    }
writeFileSync(out, encodePng(sheet.pw, sheet.ph, sheet.data));
