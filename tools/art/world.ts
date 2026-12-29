/**
 * The map of the world: five lands around the mere, seen from very high up. The
 * land has a height, and light falls on it from the upper left as it does
 * everywhere else. Places are part of the picture; the game only adds what
 * changes: pennants, creatures, lit doors and clouds.
 */
import { boulder, LANDMARKS, peak, roundTree, spruce, willow } from './landmarks.ts';
import { hash, noise, smooth } from './noise.ts';
import { alpha, blend, type Colour, INK, R, type Ramp, toneAt, WHITE } from './palette.ts';
import { FINE, Surface, softly } from './surface.ts';

export const MAP_W = 184;
export const MAP_H = 226;
type Spot = readonly [x: number, y: number];

/** Middle of each land, and how far it reaches: meadow, forest, hills, marsh, snow. */
const HEARTS: readonly (readonly [number, number, number])[] = [
  [104, 192, 1.3],
  [22, 138, 1],
  [36, 48, 1.06],
  [158, 122, 0.95],
  [134, 32, 1.06],
];
/** Every place, by the name of its room. */
export const PLACES: Record<string, Spot> = {
  village: [96, 156],
  farm: [66, 170],
  workshop: [130, 158],
  'field-1': [94, 188],
  'field-2': [126, 190],
  'field-3': [156, 184],
  'hall-1': [168, 212],
  'work-1': [58, 202],
  'field-4': [32, 174],
  'field-5': [18, 146],
  'field-6': [50, 116],
  'hall-2': [18, 114],
  'work-2': [46, 144],
  'field-7': [58, 86],
  'field-8': [22, 64],
  'field-9': [58, 36],
  'hall-3': [20, 32],
  'work-3': [56, 61],
  'field-10': [114, 92],
  'field-11': [152, 98],
  'field-12': [164, 130],
  'hall-4': [164, 160],
  'work-4': [134, 126],
  'field-13': [154, 66],
  'field-14': [118, 66],
  'field-15': [92, 40],
  'hall-5': [120, 30],
  'work-5': [152, 36],
};
/** From the middle of a place to the ground it stands on. */
const FOOT = 10;
const ROADS: readonly (readonly string[])[] = [
  ['farm', 'village', 'workshop'],
  ['village', 'field-1', 'field-2', 'field-3', 'hall-1'],
  ['work-1', 'field-1'],
  ['farm', 'field-4', 'field-5', 'hall-2', 'field-6', 'field-7'],
  ['work-2', 'field-6'],
  ['field-7', 'work-3', 'field-8', 'hall-3', 'field-9'],
  ['field-9', 'field-15', 'hall-5'],
  ['field-7', 'field-10', 'field-11', 'field-12', 'hall-4'],
  ['work-4', 'field-12'],
  ['field-11', 'field-13', 'field-14', 'field-15'],
  ['field-13', 'work-5'],
];
/** Where the name of each land is written. */
export const NAMES: readonly Spot[] = [
  [106, 214],
  [30, 191],
  [38, 3],
  [140, 142],
  [150, 4],
];
/** Where clouds hang over a land nobody has the road to yet. */
export const CLOUDS: readonly (readonly Spot[])[] = [
  [],
  [
    [14, 108],
    [48, 112],
    [24, 130],
    [54, 138],
    [10, 152],
    [36, 160],
    [22, 178],
  ],
  [
    [16, 16],
    [50, 14],
    [30, 36],
    [66, 40],
    [14, 56],
    [46, 62],
    [24, 82],
    [64, 86],
  ],
  [
    [112, 86],
    [148, 84],
    [176, 100],
    [128, 108],
    [160, 116],
    [140, 130],
    [174, 138],
    [156, 156],
  ],
  [
    [94, 24],
    [126, 12],
    [160, 14],
    [108, 46],
    [142, 40],
    [174, 40],
    [122, 68],
    [158, 66],
  ],
];
/** Where light falls out of the door of each dungeon. */
export const DOORS: Record<string, Spot> = Object.fromEntries(
  Object.entries(LANDMARKS).flatMap(([name, { picture, door }]) => {
    const at = PLACES[name];
    return door && at ? [[name, [at[0] - picture.w / 2 + door[0], at[1] + FOOT - picture.h + door[1]] as const]] : [];
  }),
);

const LANDS: readonly Ramp[] = [
  R.leaf,
  R.pine,
  [0x5a3a24ff, 0x8a6228ff, 0xb98a35ff, 0xdcb44eff, 0xf4dc8eff],
  [0x2f3a2aff, 0x52602fff, 0x76843dff, 0x98a550ff, 0xc4cc78ff],
  [0x6f8fc0ff, 0x9fbfdeff, 0xc9e0efff, 0xe8f4faff, 0xffffffff],
];
const CLIFFS: readonly Ramp[] = [R.stone, R.bark, R.bark, R.slate, R.slate];

// ---- Water: the mere, two streams, and pools in the marsh. Each function says how far in one is: 1 at the shore, 0 in the middle.

const MERE = [92, 122, 29, 15] as const;
const mere = (x: number, y: number): number =>
  Math.hypot((x - MERE[0]) / MERE[2], (y - MERE[1]) / MERE[3]) + (noise(x, y, 11, 5) - 0.5) * 0.42 + (noise(x, y, 4, 6) - 0.5) * 0.1;
const STREAMS: readonly (readonly Spot[])[] = [
  [
    [112, 124],
    [124, 142],
    [146, 144],
    [149, 160],
    [168, 178],
    [166, 194],
    [150, 204],
    [146, 226],
  ],
  [
    [76, -4],
    [77, 24],
    [80, 50],
    [82, 72],
    [84, 92],
    [88, 112],
  ],
];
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
    const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 1.5);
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

export function paintWorld(): Surface {
  return softly(paint);
}
function paint(): Surface {
  const s = new Surface(MAP_W, MAP_H, FINE);
  const [w, h] = [s.pw, s.ph];
  const at = (i: number, j: number): number => Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i));

  // ---- Roads first, because the land makes way for them
  const roads: Spot[] = [];
  for (const road of ROADS)
    for (let i = 1; i < road.length; i++) {
      const [a, b] = [PLACES[road[i - 1] as string], PLACES[road[i] as string]] as [Spot, Spot];
      const [ax, ay, bx, by] = [a[0], a[1] + FOOT + 1, b[0], b[1] + FOOT + 1];
      const far = Math.hypot(bx - ax, by - ay);
      const bend = (hash(ax, by, 1) - 0.5) * Math.min(14, far * 0.4);
      for (let t = 0; t <= far * 2; t++) {
        const u = t / (far * 2);
        const off = Math.sin(u * Math.PI) * bend + Math.sin(u * far * 0.35) * 0.8 * Math.sin(u * Math.PI);
        roads.push([ax + (bx - ax) * u - ((by - ay) / far) * off, ay + (by - ay) * u + ((bx - ax) / far) * off]);
      }
    }
  const road = farFrom(roads, 9);
  const stream = farFrom(STREAMS.flatMap(flowing), 9);
  const spots = Object.values(PLACES);

  // ---- What land it is, how high, and how wet
  const land = new Uint8Array(w * h);
  const high = new Float32Array(w * h);
  const wet = new Float32Array(w * h);
  const heightAt = (x: number, y: number): number => {
    const [wx, wy] = [x + (noise(x, y, 19, 3) - 0.5) * 34, y + (noise(x, y, 19, 4) - 0.5) * 34];
    const pull = HEARTS.map(([hx, hy, reach]) => Math.exp(-((Math.hypot(wx - hx, wy - hy) / reach) ** 2) / 900));
    const sum = pull.reduce((a, b) => a + b, 1e-9);
    const rough = noise(x, y, 15, 21) * 0.65 + noise(x, y, 6.5, 22) * 0.35;
    // Hills and snow go up in steps; the rest rolls.
    const steps = (v: number, size: number): number => {
      const n = Math.floor(v / size);
      return (n + smooth(Math.min(1, Math.max(0, (v / size - n - 0.36) / 0.2)))) * size;
    };
    const heights = [2 + rough * 5, 4 + rough * 7, steps(5 + rough * 21, 5.5), 1 + rough * 3.4, steps(8 + rough * 20, 6)];
    return heights.reduce((total, v, i) => total + (v * (pull[i] as number)) / sum, 0);
  };
  const level = spots.map(([x, y]) => heightAt(x, y + 4));
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [x, y] = [i / FINE, j / FINE];
      const n = j * w + i;
      // The border between two lands is ragged, and grass of one grows into the other.
      const [wx, wy] = [
        x + (noise(x, y, 17, 3) - 0.5) * 32 + (noise(x, y, 1.6, 13) - 0.5) * 9,
        y + (noise(x, y, 17, 4) - 0.5) * 32 + (noise(x, y, 1.6, 14) - 0.5) * 9,
      ];
      const near = HEARTS.map(([hx, hy, reach]) => Math.hypot(wx - hx, wy - hy) / reach);
      land[n] = near.indexOf(Math.min(...near));
      let up = heightAt(x, y);
      // Every place has a piece of level ground, and so have the roads.
      spots.forEach(([px, py], k) => {
        const d = Math.hypot((x - px) / 19, (y - py - 3) / 14);
        if (d < 1.35) up += ((level[k] as number) - up) * (1 - smooth(Math.max(0, (d - 0.75) / 0.6)));
      });
      const shore = mere(x, y);
      const brook = (stream[n] as number) / (1.7 + noise(x, y, 9, 31) * 0.9);
      const pool =
        land[n] === 3 && spots.every(([px, py]) => Math.hypot(px - x, (py + 3 - y) * 1.3) > 15) ? 1.9 - noise(x, y * 1.5, 11, 41) * 1.5 : 9;
      wet[n] = Math.min(shore, brook, (road[n] as number) < 3 ? 9 : pool);
      if (wet[n] < 1.5) up = Math.min(up, 1 + Math.max(0, wet[n] - 1) * 6);
      high[n] = up;
    }

  // ---- Light on the land
  const ground = (i: number, j: number): Colour => {
    const n = at(i, j);
    const [x, y] = [i / FINE, j / FINE];
    const which = land[n] as number;
    const ramp = LANDS[which] as Ramp;
    const here = high[n] as number;
    // A step down towards us is a cliff, and shows its rock.
    const drop = here - (high[at(i, j + 3)] as number);
    const above = (high[at(i, j - 3)] as number) - here;
    if (above > 1.15 && which !== 0) {
      const rock = CLIFFS[which] as Ramp;
      const crack = noise(x, y * 0.35, 1.1, 51) - 0.5;
      const layer = Math.sin(y * 3.1 + noise(x, y, 7, 52) * 5) * 0.3;
      return toneAt(rock, 1.7 + crack * 2.2 + layer + (above > 2.2 ? 0.4 : 0));
    }
    const slope = here - (high[at(i - 3, j - 3)] as number);
    const rolling = here - (high[at(i - 12, j - 9)] as number);
    // Whatever is higher up towards the light keeps it away.
    let dark = 0;
    for (let d = 2; d < 20; d += 2)
      if ((high[at(i - Math.round(d * 0.95), j - Math.round(d * 0.5))] as number) - here > d * 0.36) dark = Math.max(dark, 1 - d / 26);
    const speck = noise(x, y, 1.3, 61) - 0.5;
    const patch = noise(x, y, 9, 62) - 0.5;
    let tone = (which === 4 ? 2.9 : 2.35) + slope * 0.5 + rolling * 0.12 + patch * 0.9 + speck * 0.55 - dark * 0.9;
    if (drop > 1.15 && which) tone += 0.9;
    if (which === 1) tone -= 0.25;
    const colour = toneAt(ramp, Math.max(0.4, Math.min(3.8, tone)));
    // Blades, flowers and flakes, a few of each.
    const roll = hash(i, j >> 1, 63);
    if (roll > 0.982 && !dark) return toneAt(ramp, Math.min(4, tone + 1));
    if (which === 0 && roll < 0.0045) return hash(i, j, 64) > 0.5 ? R.gold[4] : R.pink[4];
    return colour;
  };
  s.dots((i, j) => {
    const n = j * w + i;
    const depth = wet[n] as number;
    if (depth >= 1.24) return ground(i, j);
    const [x, y] = [i / FINE, j / FINE];
    const which = land[n] as number;
    const inMere = mere(x, y) < 1;
    if (depth >= 1) {
      // The bank: sand by the mere, earth by a brook, ice up north.
      if (depth > 1.12) return blend(ground(i, j), which === 4 ? R.ice[1] : R.wood[1], 0.42);
      return which === 4
        ? R.ice[4]
        : inMere || mere(x, y) < 1.2
          ? toneAt(R.cream, 2.4 + noise(x, y, 2, 71))
          : toneAt(which === 3 ? R.moss : R.cream, 1.4);
    }
    const ramp = which === 3 && !inMere && mere(x, y) > 1.15 ? R.teal : R.blue;
    // The bank throws its shadow on the water below it.
    if ((wet[at(i, j - 2)] as number) >= 1) return ramp[0];
    if (depth > 0.93) return ramp[4];
    if ((wet[at(i, j - 4)] as number) >= 1) return ramp[1];
    const wave = noise(x * 0.8, y * 3.2, 5, 72);
    const deep = (inMere ? 1 + depth * 1.75 : 2.2) + (noise(x, y, 8, 73) - 0.5) * 0.5;
    if (wave > 0.72 && noise(x * 0.8, (y - 0.5) * 3.2, 5, 72) <= 0.72) return toneAt(ramp, deep + 1.4);
    return toneAt(ramp, deep + (wave > 0.6 ? 0.4 : 0));
  });

  // ---- Roads, worn into the ground, and bridges where they meet water
  const sand: readonly Ramp[] = [R.cream, R.wood, R.cream, R.stone, R.ice];
  s.dots((i, j) => {
    const n = j * w + i;
    const [x, y] = [i / FINE, j / FINE];
    const d = (road[n] as number) + (noise(x, y, 2.2, 81) - 0.5) * 0.9;
    if (d > 2.4 || (wet[n] as number) < 1.05) return undefined;
    const which = land[n] as number;
    if (d > 1.75) return alpha(INK, 0.2);
    const ramp = sand[which] as Ramp;
    const base = which === 1 ? 2.7 : which === 4 ? 1.4 : which === 3 ? 2.5 : 2.2;
    const under = (road[at(i, j - 2)] as number) > 1.6 ? -0.8 : 0;
    return toneAt(ramp, base + under + (noise(x, y, 1.1, 82) - 0.5) * 1.1 + (d < 0.7 ? 0.35 : 0));
  });
  const crossings = roads.filter(([x, y]) => (wet[at(Math.round(x * FINE), Math.round(y * FINE))] as number) < 1.12);
  for (const [x, y] of crossings) s.rect(Math.round(x * 2) / 2 - 1.5, Math.round(y * 2) / 2 + 1, 3.5, 1.5, alpha(INK, 0.4));
  crossings.forEach(([x, y], k) => {
    s.rect(Math.round(x * 2) / 2 - 1.5, Math.round(y * 2) / 2 - 1.5, 3, 3, k % 3 ? R.wood[3] : R.wood[2]);
  });
  crossings.forEach(([x, y], k) => {
    if (k % 4) return;
    s.rect(Math.round(x * 2) / 2 - 1.5, Math.round(y * 2) / 2 - 2, 0.5, 1.5, R.wood[1]).rect(
      Math.round(x * 2) / 2 + 1.5,
      Math.round(y * 2) / 2,
      0.5,
      1.5,
      R.wood[1],
    );
  });

  // ---- Everything that stands up, from back to front, each with its shadow
  interface Thing {
    readonly picture: Surface;
    readonly x: number;
    readonly foot: number;
    readonly place?: boolean;
  }
  const things: Thing[] = Object.entries(LANDMARKS).map(([name, { picture }]) => {
    const [x, y] = PLACES[name] as Spot;
    return { picture, x, foot: y + FOOT, place: true };
  });
  const taken = (x: number, foot: number, half: number, tall: number): boolean =>
    things.some(
      (t) => t.place && Math.abs(t.x - x) < t.picture.w / 2 + half - 1 && foot > t.foot - t.picture.h * 0.55 && foot - tall < t.foot + 3,
    );
  const firm = (x: number, y: number, gap: number): boolean => {
    const n = at(Math.round(x * FINE), Math.round(y * FINE));
    return (
      (wet[n] as number) > 1.3 && (road[n] as number) > gap && (wet[at(Math.round(x * FINE), Math.round((y + 2) * FINE))] as number) > 1.25
    );
  };
  // Mountains: along the upper edge, and wherever else there is room for something that large.
  const RANGE: readonly (readonly [x: number, foot: number, w: number, h: number, snow: number])[] = [
    [172, 26, 34, 30, 0.6],
    [140, 14, 30, 22, 0.62],
    [98, 13, 28, 20, 0.55],
    [178, 52, 26, 25, 0.5],
    [176, 78, 22, 19, 0.45],
    [134, 48, 20, 17, 0.45],
    [40, 14, 26, 18, 0],
    [66, 12, 20, 14, 0],
    [4, 16, 22, 20, 0],
    [2, 52, 20, 20, 0],
    [40, 48, 16, 14, 0],
    [36, 82, 18, 15, 0],
    [4, 88, 18, 16, 0],
    [78, 62, 14, 12, 0],
  ];
  RANGE.forEach(([x, foot, wide, tall, snow], v) => {
    things.push({ picture: peak(wide, tall, snow ? R.slate : v % 2 ? R.copper : R.bark, snow, v), x, foot, place: true });
  });
  for (let gy = 0; gy < 62; gy++)
    for (let gx = 0; gx < 42; gx++) {
      const [x, y] = [gx * 4.5 + hash(gx, gy, 91) * 4, gy * 3.8 + hash(gx, gy, 92) * 3 + 6];
      const which = land[at(Math.round(x * FINE), Math.round((y - 1) * FINE))] as number;
      // Trees keep company: woods, and clearings between them.
      const crowd = noise(x, y, 17, 93) * 0.7 + noise(x, y, 7, 94) * 0.3;
      const wanted = [0.56, 0.37, 0.66, 0.62, 0.52][which] as number;
      if (crowd < wanted || hash(gx, gy, 95) > ([0.6, 0.92, 0.5, 0.5, 0.72][which] as number)) continue;
      if (!firm(x, y, 5) || taken(x, y, 5, 10)) continue;
      const v = Math.floor(hash(gx, gy, 96) * 40);
      const picture =
        which === 0
          ? v % 9 === 0
            ? roundTree(R.autumn, v)
            : roundTree(R.leaf, v)
          : which === 1
            ? v % 5 === 0
              ? spruce(false, v)
              : roundTree(R.pine, v)
            : which === 2
              ? v % 4 === 0
                ? boulder(R.bark, false, v)
                : roundTree(v % 3 ? R.autumn : R.copper, v)
              : which === 3
                ? v % 4 === 0
                  ? boulder(R.slate, false, v)
                  : willow(v)
                : v % 6 === 0
                  ? boulder(R.slate, true, v)
                  : spruce(true, v);
      things.push({ picture, x, foot: y });
    }
  // Reeds and lilies at home in the marsh; nothing that needs a shadow.
  for (let k = 0; k < 90; k++) {
    const [x, y] = [100 + hash(k, 1, 97) * 84, 82 + hash(k, 2, 97) * 84];
    const n = at(Math.round(x * FINE), Math.round(y * FINE));
    if (land[n] !== 3 || Math.abs((wet[n] as number) - 1.1) > 0.16) continue;
    for (const [dx, tall] of [
      [0, 4],
      [1.5, 5],
      [3, 3.4],
    ] as const)
      s.line(x + dx, y, x + dx, y - tall, R.moss[3], 0.5).rect(x + dx - 0.25, y - tall - 1, 1, 1.5, R.wood[2]);
  }

  things.sort((a, b) => a.foot - b.foot);
  const shade = new Uint8Array(w * h);
  for (const { picture: p, x, foot } of things) {
    const [left, base] = [Math.round((x - p.w / 2) * FINE), Math.round(foot * FINE)];
    for (let j = 0; j < p.ph; j++)
      for (let i = 0; i < p.pw; i++) {
        if (!(p.at(i, j) & 255)) continue;
        const up = p.ph - j;
        const [u, v] = [left + i + Math.round(up * 0.58), base - 1 + Math.round(up * 0.1) - Math.round(up * 0.02)];
        for (const dy of [0, -1]) if (u >= 0 && u < w && v + dy >= 0 && v + dy < h) shade[(v + dy) * w + u] = 1;
        // And right under it, where no light gets to at all.
        if (up < 4)
          for (const dx of [-1, 0, 1])
            if (left + i + dx >= 0 && left + i + dx < w && base < h) shade[Math.min(h - 1, base) * w + left + i + dx] = 1;
      }
  }
  s.dots((i, j) => (shade[j * w + i] ? alpha(land[j * w + i] === 4 ? 0x3a5a9aff : 0x14203aff, 0.36) : undefined));
  for (const { picture: p, x, foot } of things) s.stamp(p, x - p.w / 2, foot - p.h);

  // ---- On the mere: an island with one tree, a boat, and light on the waves
  const isle = roundTree(R.leaf, 2);
  s.ball(80, 122, 6, 2.6, [R.blue[4], R.blue[4], R.blue[4], R.blue[4], R.blue[4]])
    .ball(80, 121.4, 5.2, 2.2, R.cream)
    .ball(80, 120.8, 4.4, 1.7, R.leaf);
  s.stamp(isle, 80 - isle.w / 2, 121 - isle.h);
  s.ball(103, 124.6, 5, 1, [INK, INK, INK, INK, INK].map((c) => alpha(c, 0.3)) as unknown as Ramp);
  s.part((p) =>
    p.poly(
      [
        [97.4, 120.6],
        [108, 120.6],
        [106, 124],
        [99.6, 124],
      ],
      R.wood,
    ),
  );
  s.part((p) => p.rect(102.4, 111.4, 0.75, 9.2, R.wood[1]))
    .part((p) =>
      p.poly(
        [
          [103.4, 111.6],
          [108.6, 119.4],
          [103.4, 119.4],
        ],
        R.cream,
      ),
    )
    .part((p) =>
      p.poly(
        [
          [102, 113],
          [98.4, 119.4],
          [102, 119.4],
        ],
        R.cream,
      ),
    );
  for (let k = 0; k < 26; k++) {
    const [x, y] = [66 + hash(k, 5, 98) * 54, 110 + hash(k, 6, 98) * 24];
    if (mere(x, y) < 0.86 && mere(x + 3, y) < 0.86)
      s.rect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, 1 + hash(k, 7, 98) * 2.5, 0.5, k % 3 ? R.blue[4] : WHITE);
  }

  // ---- The edge of the sheet darkens, as old paper does
  s.dots((i, j) => {
    const edge = Math.min(i, j, w - 1 - i, h - 1 - j) / FINE + (noise(i / FINE, j / FINE, 5, 99) - 0.5) * 5;
    return edge < 1.5 ? alpha(0x2a1a1eff, 0.42) : edge < 4 ? alpha(0x2a1a1eff, 0.24) : edge < 7 ? alpha(0x2a1a1eff, 0.1) : undefined;
  });
  return s;
}
