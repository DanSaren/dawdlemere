import { type Colour, R, type Ramp } from '../palette.ts';
import { Surface } from '../surface.ts';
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

/** Half as large again, with corners kept round: three times larger by rule, then every second pixel. */
function grow(s: Surface): Surface {
  const at = (x: number, y: number): Colour => s.get(x, y);
  const big = new Surface(s.w * 3, s.h * 3);
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const [a, b, c, d, e, f, g, h, i] = [-1, 0, 1].flatMap((v) => [-1, 0, 1].map((u) => at(x + u, y + v))) as [
        Colour,
        Colour,
        Colour,
        Colour,
        Colour,
        Colour,
        Colour,
        Colour,
        Colour,
      ];
      const [db, bf, dh, hf] = [
        d === b && d !== h && b !== f,
        b === f && b !== d && f !== h,
        d === h && d !== b && h !== f,
        h === f && d !== h && b !== f,
      ];
      const out = [
        db ? d : e,
        (db && e !== c) || (bf && e !== a) ? b : e,
        bf ? f : e,
        (db && e !== g) || (dh && e !== a) ? d : e,
        e,
        (bf && e !== i) || (hf && e !== c) ? f : e,
        dh ? d : e,
        (dh && e !== i) || (hf && e !== g) ? h : e,
        hf ? f : e,
      ];
      out.forEach((colour, n) => (big.data[(y * 3 + Math.floor(n / 3)) * big.w + x * 3 + (n % 3)] = colour));
    }
  return new Surface(Math.ceil(big.w / 2), Math.ceil(big.h / 2)).fill((x, y) => big.get(x * 2, y * 2) || undefined);
}

export const elites: Record<string, Surface> = Object.fromEntries(
  Object.entries(DYES).map(([id, dyes]) => {
    const swap = new Map(dyes.flatMap(([from, to]) => from.map((c, i) => [c, to[i] as Colour] as const)));
    return [`elite-${id}`, grow((monsters[id] as Surface).map((c) => swap.get(c) ?? c))];
  }),
);
