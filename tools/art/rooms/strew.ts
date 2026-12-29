/** Small things on the ground itself: leaves, stones, twigs, clover, puddles. They lie in company, never evenly. */
import { hash, noise } from '../noise.ts';
import { alpha, blend, type Colour, INK, R, type Ramp, toneAt, WHITE } from '../palette.ts';
import { FINE, type Surface } from '../surface.ts';
import type { Look } from './maps.ts';

interface Tones {
  readonly base: Colour;
  readonly patch: Colour;
  readonly blade: Colour;
  readonly dark: Colour;
}
type Mark = (s: Surface, x: number, y: number, roll: number) => void;
const dots = (s: Surface, x: number, y: number, list: readonly (readonly [number, number, Colour])[]): void => {
  for (const [i, j, c] of list) s.dot(x + i, y + j, c);
};
const SHADE = alpha(INK, 0.26);

const leaf =
  (ramps: readonly Ramp[]): Mark =>
  (s, x, y, roll) => {
    const r = ramps[Math.floor(roll * 97) % ramps.length] as Ramp;
    const turned = roll * 1000 - Math.floor(roll * 1000) > 0.5;
    if (turned)
      dots(s, x, y, [
        [1, 2, SHADE],
        [2, 2, SHADE],
        [3, 1, SHADE],
        [0, 1, r[2]],
        [1, 0, r[3]],
        [1, 1, r[2]],
        [2, 0, r[3]],
        [2, 1, r[1]],
        [3, 0, r[1]],
      ]);
    else
      dots(s, x, y, [
        [1, 3, SHADE],
        [2, 3, SHADE],
        [0, 0, r[3]],
        [1, 1, r[3]],
        [0, 1, r[2]],
        [1, 2, r[2]],
        [2, 2, r[1]],
      ]);
  };
const twig: Mark = (s, x, y, roll) => {
  const n = 6 + (Math.floor(roll * 60) % 6);
  for (let i = 0; i < n; i++)
    s.dot(x + i, y + Math.round(i * 0.35), i % 4 === 1 ? R.bark[3] : R.bark[2]).dot(x + i, y + 1 + Math.round(i * 0.35), SHADE);
  s.dot(x + 3, y - 1, R.bark[2]).dot(x + 4, y - 2, R.bark[2]);
};
const stones =
  (ramp: Ramp): Mark =>
  (s, x, y, roll) => {
    for (const [i, j, r] of [
      [0, 0, 2],
      [5, 1, 1.4],
      [2, 4, 1.2],
    ] as const) {
      if (r < 2 && hash(x + i, y, 5) < 0.35) continue;
      const size = r + (roll > 0.99 ? 1 : 0);
      s.ball((x + i) / FINE + 0.4, (y + j) / FINE + 0.9, size * 0.8, size * 0.5, [SHADE, SHADE, SHADE, SHADE, SHADE]).ball(
        (x + i) / FINE,
        (y + j) / FINE,
        size * 0.75,
        size * 0.6,
        ramp,
      );
    }
  };
/** A clump of taller grass, bent the way the wind goes. */
const clump =
  (low: Colour, middle: Colour, tip: Colour): Mark =>
  (s, x, y, roll) => {
    for (let i = -5; i <= 5; i++) {
      const h = 4 + Math.floor(hash(x + i, y, 7) * 6) - Math.abs(i) * 0.6;
      for (let j = 0; j < h; j++) {
        const bend = Math.round((j / 9) ** 2 * (3 + roll * 2) + i * j * 0.05);
        s.dot(x + i + bend, y - j, j < 2 ? low : j >= h - 1.5 ? tip : middle);
      }
      s.dot(x + i + 2, y + 1, SHADE);
    }
  };
const bloom =
  (petals: readonly Colour[], green: Colour): Mark =>
  (s, x, y, roll) => {
    const c = petals[Math.floor(roll * 311) % petals.length] as Colour;
    for (const [i, j] of [
      [0, 0],
      [5, 2],
      [-4, 3],
      [2, 6],
      [-2, -4],
    ] as const) {
      if (hash(x + i, y + j, 9) < 0.3) continue;
      dots(s, x + i, y + j, [
        [0, 1, green],
        [1, 2, SHADE],
        [-1, 0, c],
        [1, 0, blend(c, INK, 0.18)],
        [0, -1, c],
        [0, 0, R.gold[3]],
      ]);
    }
  };
/** A patch of clover or moss, darker than the lawn around it. */
const patch =
  (dark: Colour, light: Colour, wide = 13): Mark =>
  (s, x, y, roll) => {
    for (let j = -wide * 0.55; j < wide * 0.55; j++)
      for (let i = -wide; i < wide; i++) {
        const d = Math.hypot(i / wide, j / (wide * 0.55)) + (noise(x + i, y + j, 5, 3) - 0.5) * 0.9;
        if (d > 0.75) continue;
        const cell = hash(Math.floor((x + i) / 2), Math.floor((y + j) / 2), 4 + Math.floor(roll * 9));
        if (cell > 0.42) s.dot(Math.round(x + i), Math.round(y + j), cell > 0.74 ? light : dark);
      }
  };
const crack =
  (dark: Colour, light: Colour): Mark =>
  (s, x, y) => {
    let [a, b] = [x, y];
    for (let i = 0; i < 16; i++) {
      s.dot(Math.round(a), Math.round(b), dark).dot(Math.round(a), Math.round(b) + 1, light);
      a += 1;
      b += (hash(x + i, y, 6) - 0.5) * 2.4;
    }
  };
const puddle =
  (water: Colour, sky: Colour, rim: Colour): Mark =>
  (s, x, y) => {
    for (let j = -4; j <= 4; j++)
      for (let i = -11; i <= 11; i++) {
        const d = Math.hypot(i / 11, j / 4.4) + (noise(x + i, y + j * 2, 6, 8) - 0.5) * 0.5;
        if (d < 1) s.dot(x + i, y + j, d > 0.84 ? rim : j < -1 && (i + j) % 7 < 3 ? sky : water);
      }
  };
const drift: Mark = (s, x, y, roll) => {
  const w = 10 + (Math.floor(roll * 90) % 14);
  for (let i = -w; i <= w; i++) {
    const h = Math.round(Math.cos((i / w) * (Math.PI / 2)) * 3.2);
    for (let j = 0; j < h; j++) s.dot(x + i, y - j, j === h - 1 ? WHITE : toneAt(R.ice, 3.5));
    if (h) s.dot(x + i, y + 1, toneAt(R.ice, 2.5));
  }
};
const footprints: Mark = (s, x, y) => {
  for (let i = 0; i < 5; i++) {
    const [a, b] = [x + i * 9, y + (i % 2) * 5 + i * 2];
    for (let n = 0; n < 4; n++)
      s.dot(a + n, b, toneAt(R.ice, 2))
        .dot(a + n, b + 1, toneAt(R.ice, 2.5))
        .dot(a + n, b + 2, WHITE);
  }
};

/** How often each mark turns up, by kind of ground. The numbers are tries out of a thousand. */
type Table = readonly (readonly [number, Mark])[];
function tablesOf(look: Look, t: Tones): { grass: Table; path: Table; floor: Table } {
  const tip = blend(t.patch, 0xfff2a8ff, 0.35);
  const tall = clump(blend(t.dark, INK, 0.18), blend(t.base, t.dark, 0.35), tip);
  const none: Table = [];
  switch (look) {
    case 'meadow':
      return {
        grass: [
          [34, tall],
          [26, bloom([WHITE, R.gold[4], R.pink[3]], t.dark)],
          [15, patch(blend(t.dark, t.base, 0.3), blend(t.patch, R.leaf[4], 0.3))],
          [22, leaf([R.leaf, R.gold, R.autumn])],
          [8, twig],
          [9, stones(R.stone)],
        ],
        path: [
          [26, stones(R.stone)],
          [16, leaf([R.leaf, R.autumn])],
          [3, puddle(blend(R.blue[2], R.wood[2], 0.35), R.blue[4], blend(R.wood[1], INK, 0.2))],
          [10, twig],
        ],
        floor: none,
      };
    case 'forest':
      return {
        grass: [
          [40, leaf([R.autumn, R.copper, R.moss])],
          [30, tall],
          [18, twig],
          [16, patch(R.pine[1], R.moss[3], 16)],
          [12, bloom([R.violet[3], R.ice[3]], t.dark)],
          [8, stones(R.bark)],
        ],
        path: [
          [44, leaf([R.autumn, R.copper, R.pine])],
          [18, twig],
          [12, stones(R.bark)],
        ],
        floor: none,
      };
    case 'hills':
      return {
        grass: [
          [34, clump(blend(t.dark, INK, 0.2), t.dark, R.gold[3])],
          [24, stones(R.bark)],
          [10, crack(blend(t.dark, INK, 0.4), t.patch)],
          [16, leaf([R.copper, R.red, R.gold])],
          [8, twig],
          [8, bloom([R.gold[4], R.red[3]], t.dark)],
        ],
        path: [
          [34, stones(R.stone)],
          [8, leaf([R.copper, R.gold])],
          [6, crack(blend(t.dark, INK, 0.3), R.cream[3])],
        ],
        floor: none,
      };
    case 'marsh':
      return {
        grass: [
          [38, tall],
          [14, puddle(R.teal[1], R.teal[3], blend(t.dark, INK, 0.3))],
          [18, patch(R.moss[1], R.moss[4], 14)],
          [14, stones(R.slate)],
          [14, twig],
          [10, bloom([R.cream[3], R.pink[3]], t.dark)],
        ],
        path: [
          [20, stones(R.slate)],
          [10, puddle(R.teal[1], R.teal[3], R.slate[1])],
          [18, patch(R.moss[1], R.moss[3], 9)],
          [8, crack(R.slate[1], R.stone[3])],
        ],
        floor: none,
      };
    case 'snow':
      return {
        grass: [
          [30, drift],
          [5, footprints],
          [10, twig],
          [10, stones(R.slate)],
          [10, crack(R.ice[2], WHITE)],
        ],
        path: [
          [18, stones(R.slate)],
          [16, drift],
          [6, crack(R.ice[1], WHITE)],
        ],
        floor: none,
      };
    case 'cellar':
      return {
        grass: none,
        path: none,
        floor: [
          [20, leaf([R.hair, R.leaf])],
          [16, stones(R.bark)],
          [10, twig],
        ],
      };
    case 'oak':
      return {
        grass: none,
        path: none,
        floor: [
          [34, leaf([R.autumn, R.leaf, R.moss])],
          [14, twig],
          [12, patch(R.moss[1], R.moss[3], 12)],
        ],
      };
    case 'mine':
      return {
        grass: none,
        path: none,
        floor: [
          [34, stones(R.stone)],
          [14, crack(R.bark[0], R.bark[3])],
          [10, stones(R.blue)],
        ],
      };
    case 'vault':
      return {
        grass: none,
        path: none,
        floor: [
          [16, puddle(R.teal[1], R.teal[3], R.slate[1])],
          [16, stones(R.slate)],
          [14, patch(R.pine[1], R.pine[3], 12)],
        ],
      };
    case 'belfry':
      return {
        grass: none,
        path: none,
        floor: [
          [22, drift],
          [14, stones(R.slate)],
          [10, crack(R.night[1], R.iron[3])],
        ],
      };
    case 'workshop':
      return {
        grass: none,
        path: none,
        floor: [
          [20, leaf([R.wood, R.gold])],
          [10, twig],
        ],
      };
  }
}

export function strew(
  s: Surface,
  look: Look,
  tones: Tones,
  kindAt: (x: number, y: number) => string,
  rows: readonly string[],
  seed: number,
): void {
  const tables = tablesOf(look, tones);
  for (let gy = 1; gy < 31; gy++)
    for (let gx = 1; gx < 47; gx++) {
      const [x, y] = [Math.floor(gx * 5 + hash(gx, gy, seed + 81) * 5), Math.floor(gy * 5 + hash(gx, gy, seed + 82) * 5)];
      const kind = kindAt(x, y);
      const table = kind === 'g' ? tables.grass : kind === 'p' ? tables.path : kind === 'f' ? tables.floor : null;
      if (!table || kindAt(x - 5, y) !== kind || kindAt(x + 5, y) !== kind || kindAt(x, y - 4) !== kind || kindAt(x, y + 2) !== kind)
        continue;
      // Things gather: more of them under trees and along edges, and in some corners more than in others.
      const cell = (dx: number, dy: number): string => rows[Math.floor(y / 16) + dy]?.[Math.floor(x / 16) + dx] ?? '.';
      const shelter = [cell(0, -1), cell(-1, 0), cell(1, 0), cell(0, 1), cell(-1, -1)].some((c) => 'TWb#rP'.includes(c)) ? 1.7 : 0.8;
      let roll = hash(gx, gy, seed + 83) * 1000;
      const crowd = shelter * (0.35 + noise(gx, gy, 6, seed + 84) * 1.5);
      for (const [often, mark] of table) {
        roll -= often * crowd * 1.6;
        if (roll > 0) continue;
        mark(s, x * FINE, y * FINE, hash(gx, gy, seed + 85));
        break;
      }
    }
}
