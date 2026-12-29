/**
 * The map of the world: five lands around the mere. What is painted here is
 * only the ground, and it keeps quiet: one colour and one pattern to a land, a
 * plain border, and a few trees where nobody needs the room. Everything that
 * can be pressed is a figure on a round base (see sprites/mapsigns.ts), and
 * nothing else on the map looks like that.
 */
import { boulder, peak, roundTree, spruce, willow } from './landmarks.ts';
import { hash, noise } from './noise.ts';
import { alpha, blend, type Colour, INK, R, type Ramp } from './palette.ts';
import { FINE, Surface, softly } from './surface.ts';

export const MAP_W = 204;
export const MAP_H = 244;
type Spot = readonly [x: number, y: number];

/** Where every place stands, by the name of its room. Working ground has a signboard, given by its middle. */
export const PLACES: Record<string, Spot> = {
  village: [102, 133],
  farm: [102, 163],
  workshop: [102, 200],
  'field-1': [34, 232],
  'field-2': [77, 234],
  'field-3': [127, 234],
  'hall-1': [172, 230],
  'work-1': [34, 197],
  'field-4': [60, 176],
  'field-5': [22, 176],
  'field-6': [60, 140],
  'hall-2': [21, 141],
  'work-2': [42, 101.5],
  'field-7': [62, 84],
  'field-8': [22, 84],
  'field-9': [22, 48],
  'hall-3': [62, 48],
  'work-3': [42, 10],
  'field-10': [144, 140],
  'field-11': [184, 140],
  'field-12': [184.5, 177],
  'hall-4': [147.5, 177],
  'work-4': [162, 102],
  'field-13': [182, 85],
  'field-14': [144, 85],
  'field-15': [172, 46.5],
  'hall-5': [126, 45],
  'work-5': [172, 10],
};
/** How much room a place takes up around its spot, in units: to the sides, above and below. */
export const ROOM = (name: string): readonly [side: number, up: number, down: number] =>
  name.startsWith('work-') ? [29, 6, 6] : name === 'village' ? [23, 29, 6] : name.startsWith('hall') ? [18, 30, 6] : [17, 26, 6];

/** One way through each land, and one from each land to the next. */
const ROADS: readonly (readonly (string | Spot)[])[] = [
  ['village', 'farm', 'workshop'],
  ['farm', [74, 192], 'field-1', 'field-2', 'field-3', 'hall-1'],
  ['farm', 'field-4', 'field-5', [41, 158], 'field-6', 'hall-2'],
  ['field-6', [80, 112], 'field-7', 'field-8', [41, 67], 'field-9', 'hall-3'],
  ['village', 'field-10', 'field-11', 'field-12', 'hall-4'],
  ['field-11', [197, 112], 'field-13', 'field-14', 'field-15', 'hall-5'],
];

const MERE = [101, 84, 19, 13] as const;
/** Lands are made of the ground around their places, so that a border always runs between two of them. */
const LAND_OF = (name: string): number => {
  const [kind, n] = name.split('-') as [string, string | undefined];
  return n === undefined ? 0 : kind === 'field' ? Math.floor((Number(n) - 1) / 3) : Number(n) - 1;
};
const SITES: readonly (readonly [x: number, y: number, land: number])[] = [
  ...Object.entries(PLACES).flatMap(([name, [x, y]]) =>
    (name.startsWith('work-') ? [-20, 0, 20] : [-8, 8]).map((dx) => [x + dx, name.startsWith('work-') ? y : y - 6, LAND_OF(name)] as const),
  ),
  [101, 84, 0],
  [101, 98, 0],
  [204, 206, 0],
  [80, 8, 2],
  [80, 40, 2],
  [112, 8, 4],
  [150, 206, 0],
];

/** The ground of each land: how it lies, in shade, and in the sun. */
const GROUND: readonly (readonly [plain: Colour, shade: Colour, light: Colour, edge: Colour])[] = [
  [0x86b655ff, 0x79a94fff, 0x98c463ff, 0x3f6b3bff],
  [0x3b7460ff, 0x32675aff, 0x478369ff, 0x1b3c42ff],
  [0xd3a551ff, 0xc5944aff, 0xe0b867ff, 0x74482bff],
  [0x71859aff, 0x647790ff, 0x8297a6ff, 0x33425eff],
  [0xe3edf5ff, 0xd0dfecff, 0xf4f9fcff, 0x7089acff],
];

// ---- A few things that stand about, where they are in nobody's way

type Decor = readonly [what: 'tree' | 'spruce' | 'white' | 'willow' | 'rock' | 'mesa' | 'peak', x: number, foot: number];
const DECOR: readonly Decor[] = [
  ['tree', 8, 214],
  ['tree', 57, 215],
  ['tree', 129, 208],
  ['tree', 139, 212],
  ['tree', 197, 204],
  ['spruce', 42, 124],
  ['spruce', 37, 129],
  ['spruce', 4, 118],
  ['spruce', 42, 184],
  ['spruce', 80, 160],
  ['spruce', 4, 162],
  ['mesa', 92, 24],
  ['rock', 41, 82],
  ['rock', 6, 63],
  ['rock', 80, 66],
  ['willow', 162, 158],
  ['willow', 200, 158],
  ['willow', 125, 110],
  ['peak', 106, 36],
  ['peak', 146, 30],
  ['peak', 198, 40],
  ['white', 200, 66],
  ['white', 195, 62],
  ['white', 148, 60],
  ['white', 163, 84],
];
const STANDS: Record<Decor[0], (v: number) => Surface> = {
  tree: (v) => roundTree(R.leaf, v),
  spruce: (v) => spruce(false, v),
  white: (v) => spruce(true, v),
  willow: (v) => willow(v),
  rock: (v) => boulder(R.bark, false, v),
  mesa: (v) => peak(20, 17, R.copper, 0, v),
  peak: (v) => peak(26, 23, R.slate, 0.6, v),
};
/** Takes part of the strength out of a picture, so that it stays behind what matters. */
const quiet = (s: Surface, ground: Colour): Surface => s.map((c) => blend(c, ground, 0.24));

/** Points along a line, rounded at the corners. */
const flowing = (points: readonly Spot[]): Spot[] => {
  const out: Spot[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]] as [
      Spot,
      Spot,
      Spot,
      Spot,
    ];
    const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const at = (k: 0 | 1): number =>
        0.5 *
        (2 * p1[k] +
          (p2[k] - p0[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
      out.push([at(0), at(1)]);
    }
  }
  return out;
};
/** How far every point of the map is from the nearest of some others, in units. */
const farFrom = (points: readonly Spot[], most: number): Float32Array => {
  const [w, h] = [MAP_W * FINE, MAP_H * FINE];
  const out = new Float32Array(w * h).fill(most);
  const reach = Math.ceil(most * FINE);
  for (const [x, y] of points) {
    const [cx, cy] = [Math.round(x * FINE), Math.round(y * FINE)];
    for (let j = Math.max(0, cy - reach); j < Math.min(h, cy + reach); j++)
      for (let i = Math.max(0, cx - reach); i < Math.min(w, cx + reach); i++) {
        const d = Math.hypot(i / FINE - x, j / FINE - y);
        if (d < (out[j * w + i] as number)) out[j * w + i] = d;
      }
  }
  return out;
};

/** The sheet the map is drawn on, where nobody has been yet. */
const paper = (i: number, j: number): Colour => {
  const [x, y] = [i / FINE, j / FINE];
  const v = noise(x, y, 26, 5) * 0.75 + noise(x, y, 7, 6) * 0.25;
  return v > 0.56 ? 0xead8b0ff : v > 0.4 ? 0xe6d3a8ff : 0xe1cd9fff;
};
const SEPIA = 0x8a6a48ff;

/** The world as it is known when this many lands are open: the rest is still empty paper. */
export function paintWorlds(): Surface[] {
  return softly(() => {
    const whole = paint();
    return [1, 2, 3, 4, 5].map((known) => {
      const s = new Surface(MAP_W, MAP_H, FINE);
      const { picture, land } = whole;
      const plants = DECOR.filter(
        ([, x, foot]) => (land[Math.round((foot - 1) * FINE) * MAP_W * FINE + Math.round(x * FINE)] as number) < known,
      );
      const [w, h] = [s.pw, s.ph];
      const isKnown = (i: number, j: number): boolean =>
        (land[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))] as number) < known;
      s.dots((i, j) => (isKnown(i, j) ? picture.at(i, j) : paper(i, j)));
      if (known === 5) return plant(s, land, plants);
      // The paint ends in a dry edge, and in front of it runs a line in ink.
      s.dots((i, j) => {
        if (isKnown(i, j)) return undefined;
        let near = 9;
        for (let dy = -6; dy <= 6; dy++)
          for (let dx = -6; dx <= 6; dx++) if (isKnown(i + dx, j + dy)) near = Math.min(near, Math.hypot(dx, dy));
        return near < 2 ? alpha(0x4a3024ff, 0.9) : near < 6 ? alpha(SEPIA, 0.22) : undefined;
      });
      sketch(s, isKnown);
      return plant(s, land, plants);
    });
  });
}

/** What travellers tell about the lands beyond: hills, waves and firs, in thin ink. */
function sketch(s: Surface, isKnown: (i: number, j: number) => boolean): void {
  const ink = alpha(SEPIA, 0.55);
  const line = (points: readonly Spot[]): void => {
    for (let i = 1; i < points.length; i++) {
      const [[a, b], [c, d]] = [points[i - 1], points[i]] as [Spot, Spot];
      s.line(a, b, c, d, ink, 0.5);
    }
  };
  const free = (x: number, y: number): boolean =>
    [-9, 0, 9].every((dx) => [-8, 0, 4].every((dy) => !isKnown((x + dx) * FINE, (y + dy) * FINE)));
  const signs: readonly (readonly [kind: number, x: number, y: number])[] = [
    [1, 20, 126],
    [1, 58, 132],
    [1, 38, 158],
    [1, 16, 178],
    [2, 24, 34],
    [2, 60, 44],
    [2, 34, 72],
    [2, 66, 82],
    [3, 150, 122],
    [3, 180, 142],
    [3, 146, 164],
    [3, 182, 182],
    [4, 128, 32],
    [4, 168, 36],
    [4, 146, 68],
    [4, 186, 74],
  ];
  for (const [kind, x, y] of signs) {
    if (!free(x, y)) continue;
    if (kind === 1)
      for (const [dx, dy] of [
        [-4, 0],
        [3, 2],
      ] as const)
        line([
          [x + dx, y + dy + 2],
          [x + dx, y + dy],
          [x + dx - 3, y + dy],
          [x + dx, y + dy - 7],
          [x + dx + 3, y + dy],
          [x + dx, y + dy],
        ]);
    else if (kind === 3)
      for (const dy of [0, 4])
        line([
          [x - 8 + dy, y + dy],
          [x - 5 + dy, y + dy - 2],
          [x - 2 + dy, y + dy],
          [x + 1 + dy, y + dy - 2],
          [x + 4 + dy, y + dy],
        ]);
    else {
      const tall = kind === 4 ? 10 : 6;
      line([
        [x - 9, y + 2],
        [x - 2, y + 2 - tall],
        [x + 5, y + 2],
      ]);
      line([
        [x + 1, y - 2],
        [x + 4, y - 1 - tall / 2],
        [x + 9, y + 2],
      ]);
      if (kind === 4)
        line([
          [x - 5, y - 4],
          [x - 3, y - 3],
          [x - 1.5, y - 5],
          [x + 0.5, y - 4],
        ]);
    }
  }
}

function paint(): { picture: Surface; land: Uint8Array } {
  const s = new Surface(MAP_W, MAP_H, FINE);
  const [w, h] = [s.pw, s.ph];
  const at = (i: number, j: number): number => Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i));

  // ---- Whose land it is, and how far it is to the next
  const land = new Uint8Array(w * h);
  const border = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [x, y] = [i / FINE, j / FINE];
      const [wx, wy] = [x + (noise(x, y, 13, 3) - 0.5) * 11, y + (noise(x, y, 13, 4) - 0.5) * 11];
      const near = [1e9, 1e9, 1e9, 1e9, 1e9];
      for (const [sx, sy, l] of SITES) near[l] = Math.min(near[l] as number, Math.hypot(wx - sx, wy - sy));
      const mine = near.indexOf(Math.min(...near));
      land[j * w + i] = mine;
      border[j * w + i] = (Math.min(...near.filter((_, l) => l !== mine)) - (near[mine] as number)) / 2;
    }

  // ---- Water: the mere, the brook that feeds it, and still pools in the marsh
  const brook = farFrom(
    flowing([
      [98, -4],
      [93, 18],
      [97, 40],
      [95, 58],
      [100, 76],
    ]),
    6,
  );
  const mere = (x: number, y: number): number =>
    Math.hypot((x - MERE[0]) / MERE[2], (y - MERE[1]) / MERE[3]) + (noise(x, y, 9, 5) - 0.5) * 0.3;
  const spots = Object.entries(PLACES).map(([name, [x, y]]) => [x, y, ...ROOM(name)] as const);
  const wet = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [x, y] = [i / FINE, j / FINE];
      const n = j * w + i;
      let depth = Math.min(mere(x, y), 0.55 + (brook[n] as number) / 4.4);
      if (land[n] === 3) {
        // Pools lie between the places, never under them.
        const clear = Math.min(...spots.map(([px, py, side]) => Math.hypot((px - x) / (side + 1), (py - y) / 10)));
        const pool = 1.62 - noise(x, y * 1.7, 13, 41) * 1.1;
        if (clear > 1 && (border[n] as number) > 2.5) depth = Math.min(depth, Math.max(pool, 1.9 - clear * 0.7));
      }
      wet[n] = depth;
    }

  // ---- The ground: one colour, large soft patches, and a pattern that says which land this is
  const pattern = (which: number, x: number, y: number, i: number, j: number): number => {
    // Small marks on a loose grid, each drawn with a few pixels.
    const mark = (gx: number, gy: number, seed: number, some: number): readonly [number, number] | null => {
      const [cx, cy] = [Math.floor(i / gx), Math.floor(j / gy)];
      if (hash(cx, cy, seed) > some) return null;
      return [i - cx * gx - Math.floor(hash(cx, cy, seed + 1) * (gx - 8)), j - cy * gy - Math.floor(hash(cx, cy, seed + 2) * (gy - 6))];
    };
    if (which === 0) {
      const m = mark(22, 18, 11, 0.5);
      return m && ((m[0] === 0 && m[1] >= 1 && m[1] <= 3) || (m[0] === 3 && m[1] >= 0 && m[1] <= 3)) ? -1 : 0;
    }
    if (which === 1) {
      const m = mark(16, 14, 21, 0.6);
      return m && m[0] >= 0 && m[0] < 4 && m[1] >= 0 && m[1] < 2 ? (m[1] === 0 ? 1 : -1) : 0;
    }
    if (which === 2) {
      // Lines of equal height, as on every map of hills.
      const high = noise(x, y, 24, 31) * 5.5;
      return high - Math.floor(high) < 0.07 ? -1.3 : 0;
    }
    if (which === 3) {
      const m = mark(24, 12, 41, 0.5);
      return m && m[1] === 0 && m[0] >= 0 && m[0] < 7 ? 1.2 : 0;
    }
    const m = mark(30, 18, 51, 0.5);
    return m && m[0] >= 0 && m[0] < 9 && m[1] === (m[0] < 2 || m[0] > 6 ? 1 : 0) ? -1.4 : 0;
  };
  const ground = (i: number, j: number): Colour => {
    const n = at(i, j);
    const [x, y] = [i / FINE, j / FINE];
    const which = land[n] as number;
    const [plain, shade, light, edge] = GROUND[which] as (typeof GROUND)[number];
    const patch = noise(x, y, 21, 62) + (noise(x, y, 5, 63) - 0.5) * 0.12;
    const base = patch > 0.6 ? light : patch < 0.38 ? shade : plain;
    const by = border[n] as number;
    if (by < 0.75) return blend(plain, edge, 0.8);
    if (by < 2.25) return blend(plain, edge, 0.24);
    const mark = pattern(which, x, y, i, j);
    return mark > 0 ? blend(base, light, Math.min(1, mark * 0.7)) : mark < 0 ? blend(base, edge, -mark * 0.17) : base;
  };
  s.dots((i, j) => {
    const n = j * w + i;
    const depth = wet[n] as number;
    const which = land[n] as number;
    if (depth >= 1.16) return ground(i, j);
    const [x, y] = [i / FINE, j / FINE];
    const marsh = which === 3 && mere(x, y) > 1.2;
    if (depth >= 1) return marsh ? 0x57698aff : which === 4 ? R.ice[3] : R.cream[2];
    const ramp: Ramp = marsh ? R.teal : R.blue;
    if ((wet[at(i, j - 2)] as number) >= 1) return ramp[1];
    if (depth > 0.88) return blend(ramp[3], ramp[2], 0.3);
    const wave = noise(x * 0.7, y * 3, 6, 72);
    return wave > 0.74 && !marsh ? ramp[3] : ramp[2];
  });

  // ---- Roads: one plain, pale line from place to place
  const roads = ROADS.flatMap((way) => flowing(way.map((p) => (typeof p === 'string' ? (PLACES[p] as Spot) : p))));
  const road = farFrom(roads, 6);
  s.dots((i, j) => {
    const d = (road[j * w + i] as number) + (noise(i / FINE, j / FINE, 3, 81) - 0.5) * 0.5;
    if (d > 2) return undefined;
    const which = land[j * w + i] as number;
    if (d > 1.45) return alpha(GROUND[which]?.[3] ?? INK, 0.5);
    const pale = which === 4 ? 0xb9cadcff : which === 2 ? 0xf0d9a4ff : which === 1 ? 0xb9a883ff : which === 3 ? 0xc3c3b4ff : 0xe9d9a9ff;
    return pale;
  });

  return { picture: s, land };
}

/** Puts up whatever stands about, with its shadow. */
function plant(s: Surface, land: Uint8Array, decor: readonly Decor[]): Surface {
  const [w, h] = [s.pw, s.ph];
  const shade = new Uint8Array(w * h);
  const things = decor
    .map(([what, x, foot]) => {
      const which = land[Math.round((foot - 1) * FINE) * w + Math.round(x * FINE)] as number;
      return { picture: quiet(STANDS[what](x + foot), GROUND[which]?.[0] ?? INK), x, foot };
    })
    .sort((a, b) => a.foot - b.foot);
  for (const { picture: p, x, foot } of things) {
    const [left, base] = [Math.round((x - p.w / 2) * FINE), Math.round(foot * FINE)];
    for (let j = 0; j < p.ph; j++)
      for (let i = 0; i < p.pw; i++) {
        if (!(p.at(i, j) & 255)) continue;
        const up = p.ph - j;
        const [u, v] = [left + i + Math.round(up * 0.45), base - 1 + Math.round(up * 0.08)];
        for (const dy of [0, -1]) if (u >= 0 && u < w && v + dy >= 0 && v + dy < h) shade[(v + dy) * w + u] = 1;
      }
  }
  s.dots((i, j) => (shade[j * w + i] ? alpha(0x14203aff, 0.24) : undefined));
  for (const { picture: p, x, foot } of things) s.stamp(p, x - p.w / 2, foot - p.h);
  return s;
}
