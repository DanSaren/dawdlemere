/**
 * The map of the world: five lands around the mere, painted small, and the
 * places on it. The game puts its marks where this file says they are.
 */

import { hash, noise } from './noise.ts';
import { alpha, blend, type Colour, INK, mix, R, type Ramp, WHITE } from './palette.ts';
import type { Look } from './rooms/maps.ts';
import { groundTones, LANDS } from './rooms/paint.ts';
import { FINE, Surface, sprite } from './surface.ts';
import { foliage, rock as stone } from './texture.ts';

export const MAP_W = 184;
export const MAP_H = 206;
type Spot = readonly [x: number, y: number];

const LOOKS: readonly Look[] = ['meadow', 'forest', 'hills', 'marsh', 'snow'];
/** Middle of each land, and how far it reaches. */
const HEARTS: readonly (readonly [number, number, number])[] = [
  [96, 172, 1.25],
  [24, 122, 0.95],
  [40, 46, 1],
  [158, 110, 1],
  [126, 26, 1],
];
/** Every place a mark can stand, by the name of its room. */
export const PLACES: Record<string, Spot> = {
  village: [95, 143],
  farm: [66, 147],
  workshop: [124, 145],
  'field-1': [72, 168],
  'field-2': [104, 178],
  'field-3': [134, 170],
  'hall-1': [162, 186],
  'work-1': [40, 184],
  'field-4': [38, 148],
  'field-5': [16, 130],
  'field-6': [34, 110],
  'hall-2': [13, 96],
  'work-2': [55, 124],
  'field-7': [48, 80],
  'field-8': [22, 62],
  'field-9': [44, 46],
  'hall-3': [20, 24],
  'work-3': [70, 58],
  'field-10': [122, 86],
  'field-11': [150, 96],
  'field-12': [166, 74],
  'hall-4': [168, 128],
  'work-4': [140, 122],
  'field-13': [146, 50],
  'field-14': [118, 40],
  'field-15': [96, 22],
  'hall-5': [128, 14],
  'work-5': [166, 28],
};
const ROADS: readonly (readonly string[])[] = [
  ['farm', 'village', 'workshop'],
  ['village', 'field-1', 'field-2', 'field-3', 'hall-1'],
  ['work-1', 'field-1', 'field-4', 'field-5', 'field-6', 'hall-2'],
  ['work-2', 'field-6', 'field-7', 'field-8', 'field-9', 'hall-3'],
  ['field-9', 'work-3', 'field-10', 'field-11', 'field-12', 'field-13', 'field-14', 'field-15', 'hall-5'],
  ['field-11', 'work-4', 'hall-4'],
  ['field-13', 'work-5'],
];
/** Where the name of each land is written. */
export const NAMES: readonly Spot[] = [
  [92, 197],
  [30, 166],
  [44, 6],
  [152, 150],
  [152, 4],
];
/** Where clouds hang over a land nobody has the road to yet. */
export const CLOUDS: readonly (readonly Spot[])[] = [
  [],
  [
    [18, 112],
    [44, 126],
    [14, 138],
    [36, 156],
    [40, 108],
  ],
  [
    [20, 30],
    [58, 40],
    [26, 60],
    [60, 70],
    [40, 90],
    [64, 22],
  ],
  [
    [126, 96],
    [164, 92],
    [142, 118],
    [172, 118],
    [160, 140],
    [148, 78],
  ],
  [
    [98, 28],
    [134, 26],
    [168, 24],
    [120, 52],
    [158, 56],
    [96, 48],
  ],
];

const MERE = [97, 112, 34, 21] as const;
const inMere = (x: number, y: number): boolean =>
  Math.hypot((x - MERE[0]) / MERE[2], (y - MERE[1]) / MERE[3]) + (noise(x, y, 11, 5) - 0.5) * 0.5 < 1;
/** A stream runs from the mere to the lower edge, past the orchards; another feeds it from the hills. */
const inStream = (x: number, y: number): boolean => {
  const south = y > 128 && Math.abs(x - (118 + Math.sin(y / 9) * 5 + (y - 128) * 0.62)) < 2.2;
  const north = y < 96 && y > 34 && Math.abs(x - (84 + Math.sin(y / 8) * 4 - (96 - y) * 0.05)) < 1.7;
  return south || north;
};
const landAt = (x: number, y: number): number => {
  const [wx, wy] = [x + (noise(x, y, 17, 3) - 0.5) * 34, y + (noise(x, y, 17, 4) - 0.5) * 34];
  const near = HEARTS.map(([hx, hy, reach]) => Math.hypot(wx - hx, wy - hy) / reach);
  return near.indexOf(Math.min(...near));
};

// ---- Small versions of what stands around

const bush = (leaf: Ramp, trunk: Colour): Surface =>
  sprite(8, 10, (s) => void s.rect(3, 7, 2, 3, trunk).ball(4, 4, 4, 4, leaf).shade(leaf, foliage(3, 1.7)));
const spruce = (v: number): Surface =>
  sprite(8, 11, (s) => {
    s.rect(3, 9, 2, 2, R.bark[2]);
    for (const [y, w] of [
      [0, 1.6],
      [3, 2.8],
      [6, 4],
    ] as const)
      s.poly(
        [
          [4, y],
          [4 + w, y + 4],
          [4 - w, y + 4],
        ],
        R.pine[2],
      );
    s.shade(R.pine, (x, y) => (Math.sin(y * 2.2 + Math.abs(x - 3.5)) > 0.3 ? 0.7 : -0.4));
    s.set(3, 1 + (v % 2), WHITE)
      .set(2, 5, WHITE)
      .set(3, 4, WHITE)
      .set(1, 8, WHITE)
      .set(5, 7, R.pine[1]);
  });
const hill = (rock: Ramp, snow: boolean): Surface =>
  sprite(17, 13, (s) => {
    s.poly(
      [
        [0, 13],
        [6, 1],
        [9, 0],
        [17, 13],
      ],
      rock,
    );
    s.line(8, 1, 11, 7, rock[1]).line(11, 7, 10, 12, rock[1]).shade(rock, stone(4));
    if (snow)
      s.poly(
        [
          [4, 5],
          [7, 0],
          [9, 0],
          [12, 5],
          [9, 4],
          [7, 6],
        ],
        WHITE,
      );
    else s.line(5, 3, 3, 8, rock[4]);
  });
const ruin = (): Surface =>
  sprite(
    9,
    9,
    (s) =>
      void s
        .rect(0, 3, 2, 6, R.stone[2])
        .rect(6, 0, 3, 9, R.stone[2])
        .rect(6, 0, 1, 9, R.stone[3])
        .rect(0, 3, 1, 6, R.stone[3])
        .rect(2, 6, 4, 3, R.stone[1])
        .shade(R.stone, stone(2)),
  );
const reeds = (): Surface =>
  sprite(6, 7, (s) => void s.line(1, 6, 1, 1, R.moss[3]).line(3, 6, 3, 0, R.moss[4]).line(5, 6, 5, 2, R.moss[3]).set(3, 0, R.wood[3]));

const THINGS: readonly ((v: number) => Surface)[] = [
  (v) => bush(v % 5 ? R.leaf : R.autumn, R.wood[2]),
  () => bush(R.pine, R.bark[2]),
  (v) => (v % 3 ? hill(R.copper, false) : bush(R.copper, R.hair[2])),
  (v) => (v % 4 === 0 ? ruin() : v % 2 ? reeds() : bush(R.moss, R.bark[2])),
  (v) => (v % 4 === 0 ? hill(R.slate, true) : spruce(v)),
];
const DENSE = [0.34, 0.8, 0.42, 0.42, 0.55] as const;

export function paintWorld(): Surface {
  const s = new Surface(MAP_W, MAP_H);
  const wet = (x: number, y: number): boolean => inMere(x, y) || inStream(x, y) || (landAt(x, y) === 3 && noise(x, y * 1.4, 10, 41) > 0.66);
  const half = 1 / FINE;
  s.fill((x, y) => {
    const land = landAt(x, y);
    const tones = groundTones(LANDS[LOOKS[land] as Look], LOOKS[land] as Look);
    if (wet(x, y)) {
      const [deep, shallow, foam] =
        land === 3 && !inMere(x, y)
          ? [R.teal[1], R.teal[2], R.teal[3]]
          : land === 4
            ? [R.blue[2], R.blue[3], WHITE]
            : [R.blue[2], mix(R.blue[2], R.blue[3], 0.5), R.blue[4]];
      if (!wet(x, y - half)) return blend(tones.dark, INK, 0.5);
      if (!wet(x, y - 1)) return blend(tones.dark, INK, 0.25);
      if (!wet(x, y - 1.5) || !wet(x - half, y) || !wet(x + half, y) || !wet(x, y + half)) return foam;
      if (!wet(x, y - 3) || !wet(x - 1.5, y) || !wet(x + 1.5, y) || !wet(x, y + 1.5)) return blend(shallow, foam, 0.3);
      const wave = noise(x, y * 3, 9, 7);
      const over = noise(x, (y - half) * 3, 9, 7);
      if (wave > 0.66) return over > 0.66 ? shallow : blend(shallow, foam, 0.4);
      return over > 0.66 || noise(x, y, 14, 8) < 0.42 ? blend(deep, INK, 0.14) : deep;
    }
    // A darker seam where two lands meet.
    if (landAt(x + half, y) !== land || landAt(x, y + half) !== land) return blend(tones.dark, INK, 0.2);
    if (landAt(x + 1, y) !== land || landAt(x, y + 1) !== land) return blend(tones.base, tones.dark, 0.6);
    const [px, py] = [Math.round(x * FINE), Math.round(y * FINE)];
    if (hash(px, py >> 1, 9) > 0.965) return tones.blade;
    const v = noise(x, y, 12, 2) + (noise(x, y, 2, 6) - 0.5) * 0.22;
    return v > 0.66
      ? blend(tones.patch, WHITE, 0.08)
      : v > 0.55
        ? tones.patch
        : v > 0.46
          ? blend(tones.base, tones.patch, 0.45)
          : v < 0.32
            ? blend(tones.base, tones.dark, 0.3)
            : tones.base;
  });

  // Roads: pale, a little crooked, with a shadow below.
  const path: [number, number][] = [];
  for (const road of ROADS)
    for (let i = 1; i < road.length; i++) {
      const [ax, ay] = PLACES[road[i - 1] as string] as Spot;
      const [bx, by] = PLACES[road[i] as string] as Spot;
      const far = Math.hypot(bx - ax, by - ay);
      const bend = (hash(ax, by, 1) - 0.5) * 16;
      for (let t = 0; t <= far * 2; t++) {
        const u = t / (far * 2);
        const off = Math.sin(u * Math.PI) * bend;
        path.push([ax + (bx - ax) * u - ((by - ay) / far) * off, ay + (by - ay) * u + ((bx - ax) / far) * off]);
      }
    }
  const snap = (v: number): number => Math.round(v * FINE) / FINE;
  const edge = new Surface(MAP_W, MAP_H);
  for (const [x, y] of path) edge.rect(snap(x) - 1.5, snap(y) - 1, 3.5, 3.5, INK);
  s.dots((x, y) => (edge.at(x, y) ? alpha(INK, 0.3) : undefined));
  const sand = mix(R.cream[2], R.wood[4], 0.4);
  for (const [x, y] of path) {
    const bridge = wet(Math.round(x), Math.round(y));
    s.rect(snap(x) - 1, snap(y) - 1, 2.5, 2.5, bridge ? R.wood[3] : sand);
  }
  for (const [x, y] of path) {
    const [px, py] = [Math.round(x * FINE), Math.round(y * FINE)];
    if (hash(px, py, 14) > 0.8) s.rect(px / FINE + 0.5, py / FINE + 0.5, 0.5, 0.5, blend(sand, INK, 0.3));
    else if (hash(px, py, 15) > 0.6) s.rect(px / FINE - 0.5, py / FINE - 0.5, 1, 0.5, blend(sand, 0xfff4d8ff, 0.4));
  }

  // Trees, hills and ruins, wherever nothing else is, furthest first.
  for (let gy = 0; gy < 26; gy++)
    for (let gx = 0; gx < 21; gx++) {
      const x = Math.floor(gx * 9 + hash(gx, gy, 31) * 7) + 2;
      const y = Math.floor(gy * 8 + hash(gx, gy, 32) * 6) + 8;
      const land = landAt(x, Math.min(MAP_H - 1, y - 2));
      if (hash(gx, gy, 33) > (DENSE[land] as number)) continue;
      if (Object.values(PLACES).some(([px, py]) => Math.hypot(px - x, (py + 2 - y) * 1.1) < 14)) continue;
      if (path.some(([px, py]) => Math.abs(px - x) < 6 && py > y - 11 && py < y + 3)) continue;
      const thing = (THINGS[land] as (v: number) => Surface)(Math.floor(hash(gx, gy, 34) * 60));
      if ([-4, 0, 4].some((d) => wet(x + d, y - 1) || wet(x + d, y - 5))) continue;
      s.fill((px, py) => (((px - x) / (thing.w * 0.55)) ** 2 + ((py - y) / 2) ** 2 < 1 ? alpha(INK, 0.28) : undefined));
      s.stamp(thing, Math.round(x - thing.w / 2), y - thing.h + 1);
    }

  // A boat on the mere, for whoever looks.
  s.stamp(
    sprite(
      13,
      11,
      (b) =>
        void b
          .poly(
            [
              [0, 7],
              [13, 7],
              [10, 11],
              [3, 11],
            ],
            R.wood,
          )
          .rect(6, 0, 1, 7, R.wood[1])
          .poly(
            [
              [7, 0],
              [12, 6],
              [7, 6],
            ],
            R.cream[3],
          ),
    ),
    88,
    106,
  );
  return s;
}
