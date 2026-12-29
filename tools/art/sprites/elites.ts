import { isSign, placeOf, R, type Ramp, toneAt } from '../palette.ts';
import { FINE, Surface } from '../surface.ts';
import { monsters } from './monsters.ts';

/** The colours each of them has taken on over the years. */
const DYES: Record<string, readonly (readonly [Ramp, Ramp])[]> = {
  puddling: [[R.teal, R.violet]],
  thornhog: [
    [R.wood, R.red],
    [R.cream, R.bone],
  ],
  gadabout: [
    [R.leaf, R.autumn],
    [R.violet, R.red],
  ],
  capling: [
    [R.red, R.star],
    [R.cream, R.mint],
  ],
  mothlamp: [
    [R.gold, R.blue],
    [R.red, R.gold],
    [R.copper, R.violet],
  ],
  barkling: [
    [R.bark, R.moss],
    [R.wood, R.gold],
    [R.leaf, R.pink],
  ],
  cobble: [
    [R.stone, R.copper],
    [R.moss, R.gold],
  ],
  sootling: [
    [R.slate, R.bone],
    [R.copper, R.blue],
    [R.gold, R.ice],
  ],
  kettlebat: [
    [R.copper, R.iron],
    [R.violet, R.red],
    [R.gold, R.teal],
  ],
  squelch: [
    [R.pink, R.leaf],
    [R.violet, R.gold],
  ],
  snapjaw: [
    [R.teal, R.red],
    [R.leaf, R.copper],
    [R.moss, R.copper],
  ],
  drowner: [
    [R.teal, R.night],
    [R.slate, R.violet],
    [R.moss, R.blue],
  ],
  flurry: [
    [R.ice, R.pink],
    [R.blue, R.violet],
  ],
  rimeguard: [
    [R.ice, R.gold],
    [R.blue, R.red],
    [R.iron, R.night],
  ],
  tollwraith: [
    [R.night, R.red],
    [R.gold, R.iron],
    [R.violet, R.copper],
  ],
};

/** The same creature, half as large again: drawn with three pixels to a unit, and shown with two. */
function grown(id: string, dyes: readonly (readonly [Ramp, Ramp])[]): Surface {
  const plain = monsters[id]?.again?.(FINE * 1.5) as Surface;
  const swap = new Map(dyes);
  return new Surface(plain.pw / FINE, plain.ph / FINE).dots((x, y) => {
    const c = plain.at(x, y);
    if (!(c & 255) || isSign(c)) return c;
    const [ramp, at] = placeOf(c);
    const to = swap.get(ramp);
    return to ? toneAt(to, at) : c;
  });
}

export const elites: Record<string, Surface> = Object.fromEntries(
  Object.entries(DYES).map(([id, dyes]) => [`elite-${id}`, grown(id, dyes)]),
);
