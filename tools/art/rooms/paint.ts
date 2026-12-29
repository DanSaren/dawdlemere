import { hash, noise, smooth } from '../noise.ts';
import { alpha, blend, type Colour, INK, METALS, mix, R, type Ramp, toneAt, WHITE } from '../palette.ts';
import { goods } from '../sprites/goods.ts';
import { Surface as Canvas, FINE, type Surface, sprite } from '../surface.ts';
import { bark, bricks, dents, foliage, grain, rock } from '../texture.ts';
import type { Look, RoomMap } from './maps.ts';

const CELL = 16;
export const WIDTH = 15 * CELL;
export const HEIGHT = 10 * CELL;

interface Land {
  ground: Ramp;
  path: Ramp;
  water: Ramp;
  rock: Ramp;
  flowers: Colour[];
  tree: (variant: number) => Surface;
  metal: Ramp;
  indoors?: boolean;
}

// ---- Trees

const roundTree =
  (leaf: Ramp, trunk: Ramp, fruit?: Ramp) =>
  (v: number): Surface =>
    sprite(34, 38, (s) => {
      s.part((p) =>
        p
          .poly(
            [
              [14, 24],
              [20, 24],
              [20, 34],
              [23, 37],
              [11, 37],
              [14, 34],
            ],
            trunk[2],
          )
          .rect(14, 25, 2, 10, trunk[3])
          .rect(18.5, 25, 1.5, 10, trunk[1])
          .shade(trunk, bark(v)),
      );
      s.part((p) => {
        p.ball(9, 20, 8, 7.5, leaf, -0.18).ball(25, 20, 8, 7.5, leaf, -0.22).ball(17, 23, 10, 7, leaf, -0.2);
        p.ball(17, 12, 12, 11, leaf);
        // The crown is many small crowns: each cluster has a lit top and sits in the shade of the next.
        p.shade(leaf, (x, y) => {
          let near = 9;
          let up = 0;
          for (let i = 0; i < 34; i++) {
            const [cx, cy] = [2 + hash(i, v, 5) * 30, 2 + hash(i, v, 6) * 27];
            const d = Math.hypot(x - cx, (y - cy) * 1.15);
            if (d < near) {
              near = d;
              up = y - cy;
            }
          }
          return (near > 3.2 ? -0.7 : up < -1 ? 0.7 : up > 1.3 ? -0.5 : 0) + foliage(v, 2)(x, y) * 0.7;
        });
        // A few leaves break the edge.
        for (let i = 0; i < 16; i++) {
          const a = hash(i, v, 11) * Math.PI * 2;
          const [x, y] = [17 + Math.cos(a) * 12.4, 13 + Math.sin(a) * 11.4];
          if (y < 24) p.rect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, 1, 1, toneAt(leaf, a > Math.PI && a < 5.4 ? 3 : 1.5));
        }
        if (fruit)
          for (let i = 0; i < 6; i++) {
            const [x, y] = [7 + hash(i, v, 8) * 19, 8 + hash(i, v, 9) * 15];
            p.ball(x, y + 0.6, 1.9, 1.8, [leaf[0], leaf[0], leaf[1], leaf[1], leaf[1]])
              .ball(x, y, 1.5, 1.5, fruit)
              .rect(x - 0.7, y - 0.8, 0.5, 0.5, WHITE);
          }
      });
    });

const pineTree =
  (leaf: Ramp, trunk: Ramp, snow = false) =>
  (v: number): Surface =>
    sprite(30, 42, (s) => {
      s.part((p) => p.rect(13, 34, 4, 7, trunk[2]).rect(16, 34, 1, 7, trunk[1]).shade(trunk, bark(v)));
      for (const [y, w, h] of [
        [21, 14, 15],
        [11, 11, 14],
        [1, 8, 13],
      ] as const)
        s.part((p) => {
          p.poly(
            [
              [15, y],
              [15 + w, y + h],
              [15 + w * 0.72, y + h - 1.6],
              [15 + w * 0.5, y + h + 0.4],
              [15 + w * 0.25, y + h - 1.4],
              [15, y + h + 1],
              [15 - w * 0.25, y + h - 1.4],
              [15 - w * 0.5, y + h + 0.4],
              [15 - w * 0.72, y + h - 1.6],
              [15 - w, y + h],
            ],
            leaf[2],
          );
          p.fill((x, yy) => {
            if (!p.get(x, yy)) return undefined;
            const down = (yy - y) / h;
            const side = (x - 15) / Math.max(1, down * w);
            // Boughs hang away from the trunk, and snow lies where they are level.
            const bough = Math.sin((yy - y) * 1.5 - Math.abs(x - 15) * 0.9 + hash(v, y, 2) * 5);
            const edge = 0.42 + Math.sin(x * 1.3 + v + y) * 0.07 + Math.sin(x * 2.9 + y) * 0.05;
            if (snow && down < edge) return toneAt(R.ice, side > 0.45 ? 2 : side > 0.2 ? 3 : 4);
            if (snow && down < edge + 0.05) return R.ice[1];
            if (snow && bough > 0.86 && side < 0.3) return R.ice[3];
            return toneAt(leaf, (side > 0.3 ? 1.2 : side < -0.35 ? 2.7 : 2) + (bough > 0.45 ? 0.6 : bough < -0.55 ? -0.6 : 0));
          });
        });
    });

const willow = (v: number): Surface =>
  sprite(36, 38, (s) => {
    s.part((p) =>
      p
        .line(17, 37, 16, 18, R.bark[2], 4)
        .line(17, 24, 10, 14, R.bark[2], 2)
        .line(19, 22, 26, 13, R.bark[1], 2)
        .rect(14, 35, 9, 2, R.bark[1])
        .shade(R.bark, bark(v)),
    );
    s.part((p) => {
      p.ball(18, 11, 14, 9, R.moss).shade(R.moss, foliage(v, 2.2));
      for (let x = 3; x < 33.5; x += 0.5) {
        const n = Math.round(x * 2);
        const drop = 7 + noise(x, v, 2.4, 2) * 11 + hash(n, v, 4) * 4;
        const at = (x > 24 ? 1.5 : x < 10 ? 2.7 : 2.2) + ([0, 0.6, -0.5, 0.3, -0.9][n % 5] as number);
        const top = 11 - hash(n, v, 7) * 5;
        p.rect(x, top, 0.5, 11 + drop - top, toneAt(R.moss, at)).rect(x, 10 + drop, 0.5, 1, toneAt(R.moss, at + 0.8));
      }
    });
  });

// ---- The five regions and what lies beneath them

export const LANDS: Record<Look, Land> = {
  meadow: {
    ground: R.leaf,
    path: R.wood,
    water: R.blue,
    rock: R.stone,
    flowers: [R.gold[4], R.pink[3], WHITE],
    tree: roundTree(R.leaf, R.wood, R.red),
    metal: METALS[0] as Ramp,
  },
  forest: {
    ground: R.pine,
    path: R.hair,
    water: R.teal,
    rock: R.bark,
    flowers: [R.violet[3], R.ice[2]],
    tree: roundTree(R.pine, R.bark),
    metal: METALS[2] as Ramp,
  },
  hills: {
    ground: R.autumn,
    path: R.cream,
    water: R.ice,
    rock: R.bark,
    flowers: [R.gold[3], R.red[3]],
    tree: roundTree(R.copper, R.hair),
    metal: METALS[4] as Ramp,
  },
  marsh: {
    ground: R.moss,
    path: R.stone,
    water: R.teal,
    rock: R.slate,
    flowers: [R.cream[3], R.pink[3]],
    tree: willow,
    metal: METALS[6] as Ramp,
  },
  snow: {
    ground: R.ice,
    path: R.iron,
    water: R.blue,
    rock: R.slate,
    flowers: [R.blue[3], R.violet[3]],
    tree: pineTree(R.pine, R.bark, true),
    metal: METALS[8] as Ramp,
  },
  cellar: { ground: R.wood, path: R.hair, water: R.blue, rock: R.bark, flowers: [], tree: willow, metal: R.copper, indoors: true },
  oak: { ground: R.hair, path: R.wood, water: R.teal, rock: R.wood, flowers: [], tree: willow, metal: R.leaf, indoors: true },
  mine: { ground: R.bark, path: R.stone, water: R.copper, rock: R.stone, flowers: [], tree: willow, metal: R.red, indoors: true },
  vault: { ground: R.slate, path: R.stone, water: R.teal, rock: R.teal, flowers: [], tree: willow, metal: R.teal, indoors: true },
  belfry: { ground: R.iron, path: R.ice, water: R.blue, rock: R.night, flowers: [], tree: willow, metal: R.gold, indoors: true },
  workshop: { ground: R.wood, path: R.cream, water: R.blue, rock: R.cream, flowers: [], tree: willow, metal: R.red, indoors: true },
};

/** The colours a land is really painted with: calmer than the ramp, so that figures stand out. */
export function groundTones(land: Land, look: Look): { base: Colour; patch: Colour; blade: Colour; dark: Colour } {
  const g = land.ground;
  if (look === 'snow') return { base: mix(g[3], g[4], 0.45), patch: mix(g[3], g[4], 0.8), blade: mix(g[2], g[3], 0.5), dark: g[2] };
  if (look === 'hills')
    return {
      base: mix(g[3], R.moss[3], 0.45),
      patch: mix(g[3], R.moss[3], 0.25),
      blade: mix(g[2], R.moss[2], 0.35),
      dark: mix(g[2], R.moss[1], 0.4),
    };
  if (look === 'meadow') return { base: mix(g[2], g[3], 0.45), patch: mix(g[2], g[3], 0.68), blade: mix(g[2], g[3], 0.12), dark: g[2] };
  return { base: mix(g[2], g[3], 0.12), patch: mix(g[2], g[3], 0.32), blade: mix(g[1], g[2], 0.55), dark: g[1] };
}

export interface Spots {
  look: Look;
  hero: [number, number];
  monsters: [number, number][];
  tufts: [number, number][];
  pots: [number, number][];
  secrets: [number, number][];
  work: Record<string, [number, number, string][]>;
  plots: [number, number][];
  glints: [number, number][];
}

/** Paints a room and reports where things are in it. Points are where feet stand. */
export function paintRoom({ look, map }: RoomMap, seed: number): { picture: Surface; spots: Spots } {
  const land = LANDS[look];
  const rows = map.split('\n');
  if (rows.length !== 10 || rows.some((r) => r.length !== 15)) throw new Error(`Room is not 15 x 10:\n${map}`);
  const raw = (cx: number, cy: number): string => (rows[Math.max(0, Math.min(9, cy))] as string)[Math.max(0, Math.min(14, cx))] as string;
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (/[1-4AgpFRS@]/.test(c) && [raw(x - 1, y + 1), raw(x, y + 1), raw(x + 1, y + 1)].includes('T'))
        throw new Error(`"${c}" at ${x},${y} would stand inside a tree:\n${map}`);
    }),
  );
  // Where the hero rests is path when a path runs through it.
  const cell = (cx: number, cy: number): string => {
    const c = raw(cx, cy);
    if (c !== '@') return c;
    return [raw(cx - 1, cy) + raw(cx + 1, cy), raw(cx, cy - 1) + raw(cx, cy + 1)].some((pair) => /^[,=]{2}$/.test(pair)) ? ',' : '.';
  };
  const s: Surface = new Canvas(WIDTH, HEIGHT);
  const spots = collect(rows, look, cell);
  if (land.indoors) paintIndoors(s, land, look, cell, seed);
  else paintOutdoors(s, land, look, cell, seed);
  paintThings(s, land, look, rows, seed);
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) if ((x * 7 + y * 31) % 97 === 0 && field(cell, '~', x, y, seed) > 0.8) spots.glints.push([x, y]);
  return { picture: s, spots };
}

function collect(rows: string[], look: Look, cell: (x: number, y: number) => string): Spots {
  const spots: Spots = { look, hero: [120, 96], monsters: [], tufts: [], pots: [], secrets: [], work: {}, plots: [], glints: [] };
  const work = (kind: string, x: number, y: number, way: string): void => {
    spots.work[kind] = [...(spots.work[kind] ?? []), [x, y, way]];
  };
  rows.forEach((row, cy) => {
    [...row].forEach((c, cx) => {
      const [x, y] = [cx * CELL + 8, cy * CELL + 13];
      if (c === '@') spots.hero = [x, y];
      else if ('1234'.includes(c)) spots.monsters[Number(c) - 1] = [x, y];
      else if (c === 'g') spots.tufts.push([x, y]);
      else if (c === 'p') spots.pots.push([x, y]);
      else if (c === 'A') spots.secrets.push([x, y + 2]);
      else if (c === 'W') work('wood', x, y + 14, 'up');
      else if (c === 'M') work('mine', x, y + 14, 'up');
      else if (c === 'F') work('fish', x, y, cell(cx, cy + 1) === '~' ? 'down' : cell(cx - 1, cy) === '~' ? 'left' : 'right');
      else if (c === 'V') work('smith', x, y + 13, 'up');
      else if (c === 'H') work('cook', x + 18, y, 'left');
      else if (c === 'C') work('brew', x - 18, y, 'right');
      else if (c === 'R') work('rune', x, y + 13, 'up');
      else if (c === 'S') {
        spots.plots.push([x, y]);
        work('farm', x, y + 11, 'up');
      }
    });
  });
  if (look === 'meadow' && rows[9] === '~~~~~~~=~~~~~~~')
    for (const y of [60, 110]) for (let i = 0; i < 5; i++) spots.plots.push([26 + i * 47, y]);
  return spots;
}

/** How much of a kind of ground there is at a point: blended between cells, ragged at the edge. */
function field(cell: (x: number, y: number) => string, kinds: string, x: number, y: number, seed: number, rag = 0.34): number {
  const [gx, gy] = [(x + 0.5) / CELL - 0.5, (y + 0.5) / CELL - 0.5];
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
  const [fx, fy] = [smooth(gx - ix), smooth(gy - iy)];
  const on = (a: number, b: number): number => (kinds.includes(cell(ix + a, iy + b)) ? 1 : 0);
  const v = (on(0, 0) * (1 - fx) + on(1, 0) * fx) * (1 - fy) + (on(0, 1) * (1 - fx) + on(1, 1) * fx) * fy;
  return v + (noise(x, y, 7, seed + 3) - 0.5) * rag + (noise(x, y, 2.2, seed + 4) - 0.5) * rag * 0.35;
}

/** A field worked out once for every pixel, with some room around the picture. */
const MARGIN = 40;
function chart(read: (x: number, y: number) => number): (px: number, py: number) => number {
  const [w, h] = [WIDTH * FINE + MARGIN * 2, HEIGHT * FINE + MARGIN * 2];
  const all = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) all[y * w + x] = read((x - MARGIN + 0.5) / FINE - 0.5, (y - MARGIN + 0.5) / FINE - 0.5);
  return (px, py) => all[(py + MARGIN) * w + px + MARGIN] as number;
}
/** A step on a ladder of colours. */
const rung = (ladder: readonly Colour[], v: number): Colour => ladder[Math.max(0, Math.min(ladder.length - 1, Math.floor(v)))] as Colour;

function paintOutdoors(s: Surface, land: Land, look: Look, cell: (x: number, y: number) => string, seed: number): void {
  const tones = groundTones(land, look);
  const earth =
    look === 'meadow'
      ? mix(R.wood[4], R.cream[2], 0.35)
      : look === 'forest'
        ? mix(R.wood[3], R.bark[3], 0.5)
        : look === 'hills'
          ? mix(R.cream[2], R.copper[3], 0.25)
          : look === 'marsh'
            ? mix(R.stone[2], R.moss[3], 0.3)
            : mix(R.iron[3], R.ice[2], 0.5);
  const [water, deep, foam] =
    look === 'hills'
      ? [mix(R.ice[2], R.teal[3], 0.4), mix(R.teal[3], R.blue[2], 0.3), WHITE]
      : look === 'snow'
        ? [R.blue[3], R.blue[2], WHITE]
        : look === 'meadow'
          ? [mix(R.blue[2], R.blue[3], 0.35), R.blue[2], R.blue[4]]
          : [mix(R.teal[1], R.teal[2], 0.6), R.teal[1], R.teal[3]];
  const wet = chart((x, y) => field(cell, '~=', x, y, seed));
  const worn = chart((x, y) => field(cell, ',', x, y, seed + 9, 0.5));
  const high = chart((x, y) => field(cell, '#', x, y, seed + 17, 0.3));
  const isWater = (x: number, y: number): boolean => wet(x, y) > 0.5;
  const isPath = (x: number, y: number): boolean => worn(x, y) > 0.52;
  const isHigh = (x: number, y: number): boolean => high(x, y) > 0.5;
  const u = (p: number): number => (p + 0.5) / FINE - 0.5;

  // ---- Ground: broad patches of light and shade, their edges frayed like grass
  const lawn = [
    blend(tones.base, tones.dark, 0.42),
    blend(tones.base, tones.dark, 0.18),
    tones.base,
    blend(tones.base, tones.patch, 0.5),
    tones.patch,
    blend(tones.patch, land.ground[4], look === 'snow' ? 0.5 : 0.16),
  ];
  const dirt = [blend(earth, INK, 0.2), blend(earth, INK, 0.09), earth, blend(earth, 0xfff0c8ff, 0.16), blend(earth, 0xfff4d8ff, 0.34)];
  const lie = chart((x, y) => noise(x, y, 26, seed) * 0.62 + noise(x, y, 9, seed + 1) * 0.3 + noise(x, y * 1.5, 2.2, seed + 5) * 0.13);
  s.dots((x, y) => {
    if (isPath(x, y)) {
      const [ux, uy] = [u(x), u(y)];
      const v = 2 + (noise(ux, uy * 1.6, 5, seed + 4) - 0.5) * 3.4 + (noise(ux, uy, 1.4, seed + 6) - 0.5) * 1.4 + (worn(x, y) - 0.8) * 1.6;
      if (!isPath(x, y - 1)) return blend(earth, INK, 0.5);
      if (!isPath(x, y - 2) || !isPath(x, y - 3)) return blend(earth, INK, 0.3);
      if (!isPath(x, y + 1) || !isPath(x + 1, y) || !isPath(x - 1, y)) return blend(earth, tones.dark, 0.45);
      return rung(dirt, v + 0.5);
    }
    return rung(lawn, (lie(x, y) - 0.36) * 13);
  });

  // ---- Blades of grass, pebbles and small weeds, in loose company
  const [low, tall, tip] = [
    blend(tones.base, tones.dark, 0.75),
    tones.blade,
    blend(tones.patch, land.ground[4], look === 'snow' ? 0.8 : 0.42),
  ];
  for (let gy = 0; gy < 58; gy++)
    for (let gx = 0; gx < 86; gx++) {
      const x = Math.floor(gx * 5.6 + hash(gx, gy, seed) * 6);
      const y = Math.floor(gy * 5.6 + hash(gx, gy, seed + 1) * 6);
      const roll = hash(gx, gy, seed + 2);
      const crowd = noise(gx, gy, 5, seed + 12);
      if (isPath(x, y)) {
        if (roll < 0.9 || !isPath(x + 4, y + 3) || !isPath(x - 1, y - 2)) continue;
        // A pebble, half sunk.
        const big = roll > 0.97 ? 1 : 0;
        for (let i = 0; i < 3 + big; i++) s.dot(x + i, y + 2 + big, blend(earth, INK, 0.42));
        for (let j = 0; j < 2 + big; j++)
          for (let i = 0; i < 3 + big; i++) s.dot(x + i, y + j, j ? (dirt[1] as Colour) : (dirt[4] as Colour));
        s.dot(x + 2 + big, y, dirt[2] as Colour);
      } else if (look === 'snow') {
        if (roll > 0.8)
          for (let i = 0; i < 4 + roll * 6; i++)
            s.dot(x + i, y + (i > 3 ? 1 : 0), i < 2 ? tones.blade : blend(tones.blade, tones.base, 0.4));
        else if (roll > 0.77) s.dot(x, y, WHITE).dot(x + 1, y, WHITE);
      } else if (roll > 0.8 - crowd * 0.5) {
        // Three blades lean apart; the middle one catches the light.
        const h = 3 + Math.floor(hash(gx, gy, seed + 8) * 3);
        for (let j = 0; j < h; j++) {
          s.dot(x + 2, y - j, j === h - 1 ? tip : tall);
          if (j < h - 1) s.dot(x + (j > 1 ? 0 : 1), y - j, j === h - 2 ? tall : low);
          if (j < h - 2) s.dot(x + (j > 0 ? 4 : 3), y - j, j ? tall : low);
        }
        if (look === 'marsh' && roll > 0.965)
          for (let j = 0; j < 3; j++)
            for (let i = 0; i < 9 - j; i++) s.dot(x + 6 + i, y + j, blend(tones.base, R.stone[j ? 2 : 3], j ? 0.5 : 0.65));
      } else if (roll < 0.018 && look !== 'hills') {
        // Clover, no bigger than it should be.
        for (const [i, j] of [
          [0, 0],
          [2, 0],
          [1, -1],
          [1, 1],
        ] as const)
          s.dot(x + i, y + j, blend(land.ground[3], land.ground[4], 0.35));
        s.dot(x + 1, y, low);
      }
    }
  // Grass leans over the edge of the path.
  s.dots((x, y) => {
    if (!isPath(x, y) || look === 'snow') return undefined;
    const n = 1 + Math.floor(hash(x >> 1, y >> 3, seed + 13) * 4);
    for (let d = 1; d <= n; d++) if (!isPath(x, y + d) && x % 3) return d === n ? tip : tones.base;
    return undefined;
  });

  // ---- Water: a cut bank, foam that comes and goes, ripples lying on the deep
  const pool = [blend(deep, INK, 0.24), deep, blend(deep, water, 0.5), water, blend(water, foam, 0.22)];
  const bank =
    look === 'snow'
      ? [R.ice[1], toneAt(R.ice, 0.5), R.ice[2]]
      : [blend(earth, INK, 0.36), blend(earth, INK, 0.56), blend(earth, INK, 0.16)];
  s.dots((x, y) => {
    if (!isWater(x, y)) {
      if (isWater(x, y + 1) || isWater(x + 1, y) || isWater(x - 1, y) || isWater(x, y - 1)) return blend(tones.dark, INK, 0.45);
      return isWater(x, y + 2) || isWater(x + 2, y) || isWater(x - 2, y) ? tip : undefined;
    }
    let up = 1;
    while (up < 9 && isWater(x, y - up)) up++;
    // Earth shows above the water line, in layers, with a stone here and there.
    if (up <= 5) {
      const stone = noise(u(x), u(y) * 1.4, 2.4, seed + 31) > 0.68;
      return up === 1 ? blend(tones.dark, INK, 0.3) : stone ? (up < 4 ? bank[2] : bank[1]) : up === 5 ? bank[1] : bank[up % 2];
    }
    if (up === 6) return blend(deep, INK, 0.5);
    const shore =
      !isWater(x - 1, y) || !isWater(x + 1, y) || !isWater(x, y + 1) || !isWater(x - 2, y) || !isWater(x + 2, y) || !isWater(x, y + 2);
    if (up <= 8 || shore)
      return hash(x >> 2, y >> 1, seed + 14) > 0.24
        ? up <= 7 || !isWater(x - 1, y) || !isWater(x + 1, y) || !isWater(x, y + 1)
          ? foam
          : blend(water, foam, 0.55)
        : water;
    const calm = wet(x, y);
    const [ux, uy] = [u(x), u(y)];
    const wave = noise(ux + Math.sin(uy * 0.6) * 1.5, uy * 3.4, 9, seed + 6);
    const over = noise(ux + Math.sin((uy - 0.5) * 0.6) * 1.5, (uy - 0.5) * 3.4, 9, seed + 6);
    const depth = calm > 0.97 ? 0 : calm > 0.82 ? 1 : calm > 0.68 ? 2 : 3;
    if (wave > 0.7 && over <= 0.7) return blend(pool[Math.min(4, depth + 2)] as Colour, foam, 0.3);
    if (wave > 0.7) return pool[Math.min(4, depth + 1)] as Colour;
    if (over > 0.7) return pool[Math.max(0, depth - 1)] as Colour;
    return pool[depth] as Colour;
  });

  // ---- Cliffs: grass over the lip, blocks and cracks in the face, rubble at the foot
  const FACE = 30;
  const rock = land.rock;
  s.dots((x, y) => {
    if (isHigh(x, y)) {
      let lip = 1;
      while (lip < 5 && isHigh(x, y + lip)) lip++;
      const top = [blend(rock[3], tones.base, 0.72), blend(rock[3], tones.base, 0.6), blend(rock[4], tones.patch, 0.5)];
      if (lip < 5) return lip === 1 ? blend(rock[2], tones.dark, 0.4) : lip === 2 ? tip : blend(rock[4], tones.patch, 0.45);
      if (!isHigh(x - 1, y) || !isHigh(x + 1, y) || !isHigh(x, y - 1)) return blend(rock[1], INK, 0.4);
      if (!isHigh(x - 3, y) || !isHigh(x, y - 3)) return blend(rock[4], tones.patch, 0.4);
      const [ux, uy] = [u(x), u(y)];
      return look === 'snow'
        ? rung([R.ice[3], blend(R.ice[3], R.ice[4], 0.5), R.ice[4]], noise(ux, uy, 9, seed + 21) * 2.6 + noise(ux, uy, 2, seed) * 0.5)
        : foliage(seed, 1.6)(ux, uy * 0.8) > 0.8 && noise(ux, uy + 90, 12, seed) > 0.45
          ? blend(tones.blade, rung(top, 1), 0.6)
          : rung(top, noise(ux, uy + 90, 10, seed + 21) * 2.3 + noise(ux, uy * 1.5, 2, seed + 5) * 0.8);
    }
    for (let d = 1; d <= FACE; d++) {
      if (!isHigh(x, y - d)) continue;
      if (d <= 2) return blend(rock[0], INK, 0.35);
      // Blades hang down over the edge.
      const hang = 2 + Math.floor(hash(x >> 1, seed, 41) * 6);
      if (d < hang && look !== 'snow') return d === hang - 1 ? tones.dark : blend(tones.base, tones.dark, 0.4);
      if (d < hang - 1) return R.ice[4];
      if (d >= FACE - 1) return blend(rock[0], INK, 0.5);
      const ux = u(x);
      const v = d / FINE;
      // Courses of rock that dip and rise, broken into blocks.
      const dip = noise(ux, 0, 13, seed) * 5;
      const course = Math.floor((v + dip) / 3.6);
      const inside = v + dip - course * 3.6;
      const wide = 6 + hash(course, seed, 42) * 4;
      const along = ux + hash(course, seed, 43) * 20 + noise(ux, v, 4, seed + 44) * 1.6;
      const block = Math.floor(along / wide);
      const across = along - block * wide;
      if (inside < 0.5 || across < 0.5) return rock[0];
      const own = (hash(block, course, seed + 45) - 0.5) * 1.1;
      const at =
        2.1 +
        own +
        (inside < 1.1 ? 0.8 : inside > 3 ? -0.6 : 0) +
        (across < 1.1 ? 0.5 : across > wide - 0.9 ? -0.6 : 0) -
        (v > 10 ? 0.7 : v > 6 ? 0.3 : 0);
      return toneAt(rock, Math.max(0.5, at + (noise(ux, v, 1.6, seed + 46) > 0.7 ? -0.5 : 0)));
    }
    for (let d = FACE + 1; d <= FACE + 9; d++) if (isHigh(x, y - d)) return alpha(INK, d < FACE + 5 ? 0.36 : 0.18);
    return undefined;
  });
  // What has fallen off.
  for (let x = 0; x < WIDTH * FINE; x += 5)
    for (let y = 0; y < HEIGHT * FINE - 6; y++)
      if (isHigh(x, y - FACE - 1) && !isHigh(x, y - FACE) && !isHigh(x, y) && hash(x, y, seed + 47) > 0.6) {
        const r = 1.2 + hash(x, y, 48) * 1.6;
        s.ball(x / FINE, y / FINE + 1, r, r * 0.8, rock).ball(x / FINE, y / FINE + 1 + r, r, 0.4, [INK, INK, INK, INK, INK]);
      }

  // ---- Planks where the map asks for a bridge
  const wood = grain(false, seed);
  for (let cy = 0; cy < 10; cy++)
    for (let cx = 0; cx < 15; cx++) {
      if (cell(cx, cy) !== '=') continue;
      const [x, y] = [cx * CELL, cy * CELL];
      const across = [cell(cx - 1, cy), cell(cx + 1, cy)].some((c) => c === '=' || c === ',');
      for (let j = 0; j < CELL * FINE; j++)
        for (let i = 0; i < CELL * FINE; i++) {
          const [a, b] = across ? [i / FINE, j / FINE] : [j / FINE, i / FINE];
          const plank = Math.floor(a / 4);
          const [v, edge] = [a - plank * 4, Math.min(b, 15.5 - b)];
          if (edge < 0.5) continue;
          const nail = (Math.abs(b - 2.5) < 0.3 || Math.abs(b - 13) < 0.3) && Math.abs(v - 2) < 0.3;
          const tone =
            v < 0.5
              ? 0.5
              : nail
                ? 0.5
                : v < 1
                  ? 3.5
                  : 2.8 + (hash(cx * 5 + plank, cy, seed) - 0.5) * 0.9 + wood(b, a) * 0.9 - (v > 3.4 ? 0.6 : 0);
          s.dot(x * FINE + i, y * FINE + j, edge < 1 ? R.wood[0] : toneAt(R.wood, tone));
        }
      // Ropes along both sides.
      const rope = (i: number): Colour => toneAt(R.cream, i % 4 < 2 ? 2 : 1);
      for (let i = 0; i < CELL * FINE; i++)
        for (const e of [3, 27])
          if (across) s.dot(x * FINE + i, y * FINE + e, rope(i)).dot(x * FINE + i, y * FINE + e + 1, alpha(INK, 0.4));
          else s.dot(x * FINE + e, y * FINE + i, rope(i)).dot(x * FINE + e + 1, y * FINE + i, alpha(INK, 0.4));
    }
}

function paintIndoors(s: Surface, land: Land, look: Look, cell: (x: number, y: number) => string, seed: number): void {
  const g = land.ground;
  const floor = look === 'workshop' ? mix(g[3], g[2], 0.35) : mix(g[2], g[1], look === 'belfry' ? 0.35 : 0.42);
  const boards = look === 'workshop' || look === 'oak' || look === 'cellar';
  const gap = blend(floor, INK, 0.5);
  const wall = land.rock;
  const steps = [
    blend(floor, INK, 0.3),
    blend(floor, INK, 0.14),
    floor,
    blend(floor, g[3], 0.22),
    blend(floor, g[3], 0.45),
    blend(floor, g[4], 0.4),
  ];
  const across = grain(true, seed);
  s.fill((x, y) => {
    // The middle of a room gets more light than its corners.
    const light = 0.5 - Math.hypot((x - WIDTH / 2) / 150, (y - 88) / 110) * 1.5;
    if (boards) {
      const row = Math.floor((y + 0.5) / 8);
      const v = y + 0.5 - row * 8;
      const shift = x + 0.5 + row * 23;
      const n = Math.floor(shift / 48);
      const h = shift - n * 48;
      if (v > 7.5 || h < 0.5) return gap;
      if ((h < 3 && h > 2.4) || (h > 46 && h < 46.6)) if (Math.abs(v - 2) < 0.3 || Math.abs(v - 5.5) < 0.3) return gap;
      const knot = Math.hypot((h - 10 - hash(n, row, seed + 5) * 28) / 2.4, v - 4);
      if (hash(row, n, seed + 6) > 0.72 && knot < 1.6) return knot < 0.6 ? gap : (steps[knot < 1.1 ? 1 : 3] as Colour);
      return rung(steps, 2.5 + light + (hash(row, n, seed) - 0.5) * 1.6 + across(x, y + n * 9) * 1.5 + (v < 0.5 ? 1.2 : v > 7 ? -0.8 : 0));
    }
    const [cx, cy] = [Math.floor((x + 0.5) / 16), Math.floor((y + 0.5) / 16)];
    const [h, v] = [x + 0.5 - cx * 16, y + 0.5 - cy * 16];
    // Corners wear off a flagstone first.
    const corner = Math.min(h, 16 - h) + Math.min(v, 16 - v);
    if (h > 15.5 || v > 15.5 || corner < 1 + hash(cx, cy, seed + 7) * 2) return gap;
    const chip = rock(seed + cx * 3 + cy)(x, y);
    return rung(
      steps,
      2.4 + light + (hash(cx, cy, seed) - 0.5) * 1.5 + chip * 0.9 + (h < 0.6 || v < 0.6 ? 1.3 : h > 14.8 || v > 14.8 ? -0.9 : 0),
    );
  });
  if (!boards)
    for (let i = 0; i < 16; i++) {
      let [x, y] = [hash(i, 1, seed) * 200 + 20, hash(i, 2, seed) * 110 + 30];
      for (let n = 0; n < 4; n++) {
        const [tx, ty] = [x + (hash(i, n, seed + 8) - 0.3) * 5, y + hash(i, n, seed + 9) * 4];
        s.line(x, y, tx, ty, gap, 0.5).line(x + 0.5, y + 0.5, tx + 0.5, ty + 0.5, steps[4] as Colour, 0.5);
        [x, y] = [tx, ty];
      }
    }

  // ---- Water, or molten metal in the mine
  const hot = look === 'mine';
  const pool = hot
    ? [R.red[2], toneAt(R.copper, 2.5), R.copper[3], toneAt(R.gold, 2.5), R.gold[4]]
    : [toneAt(R.teal, 0.5), R.teal[1], toneAt(R.teal, 1.5), R.teal[2], R.teal[3]];
  const wet = (x: number, y: number): boolean => cell(Math.floor((x + 0.5) / 16), Math.floor((y + 0.5) / 16)) === '~';
  s.fill((x, y) => {
    if (!wet(x, y)) {
      if (wet(x, y + 0.5) || wet(x + 0.5, y) || wet(x - 0.5, y) || wet(x, y - 0.5)) return blend(wall[0], INK, 0.4);
      if (wet(x, y + 1.5) || wet(x + 1.5, y) || wet(x - 1.5, y) || wet(x, y - 1.5))
        return toneAt(wall, hash(Math.floor(x / 5), Math.floor(y / 5), seed) * 0.8 + 2);
      return hot && (wet(x + 5, y) || wet(x - 5, y) || wet(x, y - 5) || wet(x, y + 5)) ? alpha(R.copper[3], 0.16) : undefined;
    }
    if (!wet(x, y - 5)) {
      if (!wet(x, y - 0.5)) return wall[3];
      return toneAt(wall, bricks(6, 2.5, seed)(x, y) * 0.8 + 1.4);
    }
    if (!wet(x, y - 5.5)) return pool[4];
    if (!wet(x, y - 6.5)) return pool[hot ? 3 : 3];
    const flow = noise(x + Math.sin(y * 0.5) * 2, y * 2.6, 9, seed + 6);
    const over = noise(x + Math.sin((y - 0.5) * 0.5) * 2, (y - 0.5) * 2.6, 9, seed + 6);
    if (flow > 0.66) return pool[over <= 0.66 ? 4 : 3];
    return pool[flow < 0.36 ? 0 : flow < 0.52 ? 1 : 2];
  });

  // ---- A seal or rug in the middle of the floor
  const rug = land.metal;
  const onRug = (x: number, y: number): boolean => cell(Math.floor((x + 0.5) / 16), Math.floor((y + 0.5) / 16)) === 'o';
  const within = (x: number, y: number, d: number): boolean => onRug(x - d, y) && onRug(x + d, y) && onRug(x, y - d) && onRug(x, y + d);
  s.fill((x, y) => {
    if (!onRug(x, y)) {
      // Fringe on the short sides.
      if (look === 'workshop' && (onRug(x - 2, y) || onRug(x + 2, y)) && Math.floor(y * 2) % 3) return R.cream[2];
      return onRug(x - 1, y - 1) || onRug(x, y - 1.5) ? alpha(INK, 0.28) : undefined;
    }
    if (look === 'workshop') {
      if (!within(x, y, 0.5)) return R.gold[1];
      if (!within(x, y, 1.5)) return toneAt(R.gold, Math.floor(x + y) % 4 < 2 ? 2.5 : 2);
      if (!within(x, y, 4)) return toneAt(R.red, Math.floor((x + y) / 1.5) % 2 ? 1 : 1.5);
      if (!within(x, y, 4.5)) return R.gold[2];
      const [a, b] = [((((x + 0.5) % 16) + 16) % 16) - 8, ((((y + 0.5) % 16) + 16) % 16) - 8];
      const d = Math.abs(a) + Math.abs(b);
      const weave = Math.floor(x * 2) % 2 === Math.floor(y * 2) % 2 ? 0 : -0.5;
      return d < 2
        ? R.gold[3]
        : d < 3
          ? R.red[1]
          : Math.abs(d - 6) < 0.6
            ? toneAt(R.gold, 2)
            : toneAt(R.red, 2 + weave * 0.6 + (d > 7 ? -0.5 : 0));
    }
    // Set into the floor: a metal rim, worn letters, and stone that is a little darker.
    if (!within(x, y, 0.5)) return alpha(rug[1], 0.95);
    if (!within(x, y, 1)) return alpha(rug[3], 0.9);
    if (!within(x, y, 2.5)) return alpha(toneAt(rug, 2 + dents(seed)(x, y)), 0.85);
    if (!within(x, y, 3)) return alpha(rug[0], 0.75);
    // A thin inlay, studded at every step.
    if (within(x, y, 5.5) && !within(x, y, 6)) return alpha(rug[2], Math.floor(x + y) % 6 < 1 ? 0.95 : 0.5);
    return alpha(rug[1], 0.36);
  });

  // ---- Walls: thick tops all around and a face of bricks at the back
  const solid = (x: number, y: number): boolean => cell(Math.floor((x + 0.5) / 16), Math.floor((y + 0.5) / 16)) === '#';
  const top = mix(wall[1], INK, 0.55);
  const cap = [blend(top, INK, 0.4), top, blend(top, wall[1], 0.3), blend(top, wall[2], 0.35)];
  const tops = bricks(9, 5, seed);
  s.fill((x, y) => {
    if (y < 16 || (solid(x, y) && !(x >= 11 && x < WIDTH - 11 && y < 150))) {
      if (y >= 6 && y < 26 && x >= 11 && x < WIDTH - 11) return undefined;
      return rung(cap, 1.5 + tops(x, y) * 1.1 + rock(seed)(x, y) * 0.5);
    }
    return undefined;
  });
  const course = bricks(12, 5, seed);
  s.fill((x, y) => {
    if (x < 10.6 || x >= WIDTH - 11.4 || y < 5.6 || y >= 28) return undefined;
    if (y < 6.6) return y < 6 ? wall[4] : wall[3];
    if (y >= 25.6) return y < 26.6 ? blend(wall[0], INK, 0.5) : alpha(INK, y < 27.4 ? 0.42 : 0.25);
    const moss = (look === 'vault' || look === 'oak') && noise(x, y, 6, seed + 51) - Math.abs(y - 23) * 0.035 > 0.56;
    const at = 2 + course(x, y - 6.75) * 1.1 + rock(seed + 2)(x, y) * 0.7 - (y > 21 ? 0.4 : 0);
    return moss ? toneAt(look === 'vault' ? R.pine : R.moss, at) : toneAt(wall, Math.max(0, at));
  });
  s.rect(10, 6, 1, 146, mix(top, INK, 0.4))
    .rect(WIDTH - 11, 6, 1, 146, mix(top, INK, 0.4))
    .rect(11, 151, WIDTH - 22, 1, mix(top, INK, 0.4))
    .rect(11, 28, 2, 123, alpha(INK, 0.3))
    .rect(13, 28, 2, 123, alpha(INK, 0.15))
    .rect(11, 28, WIDTH - 22, 2, alpha(INK, 0.14));
  // Doorways where the path meets the wall.
  for (let cx = 0; cx < 15; cx++) {
    if (cell(cx, 0) === ',') {
      const x = cx * 16;
      s.rect(x - 2, 8, 20, 18, wall[4]).rect(x, 10, 16, 17, INK);
      // Dressed stones around the opening, and steps going down into the dark.
      s.fill((i, j) => {
        if (i < x - 2.4 || i > x + 17.6 || j < 7.6 || j > 25.6) return undefined;
        if (i > x - 0.4 && i < x + 15.6 && j > 9.6) {
          const step = Math.floor((j - 15) / 3);
          return j < 15 ? undefined : (j - 15) % 3 < 0.7 ? blend(INK, floor, 0.16 + step * 0.13) : blend(INK, floor, 0.05 + step * 0.1);
        }
        return toneAt(wall, 3 + bricks(4, 4, 3)(i - x, j) * 0.9);
      });
    }
    if (cell(cx, 9) === ',')
      s.rect(cx * 16, 150, 16, 10, mix(floor, INK, 0.3))
        .rect(cx * 16, 150, 16, 1, alpha(INK, 0.3))
        .rect(cx * 16 - 2, 150, 2, 10, wall[2])
        .rect(cx * 16 - 2, 150, 0.5, 10, wall[3])
        .rect(cx * 16 + 16, 150, 2, 10, wall[2])
        .rect(cx * 16 + 17.5, 150, 0.5, 10, wall[0]);
  }
}

// ---- Things that stand around

const boulder = (stone: Ramp, metal?: Ramp): Surface =>
  sprite(20, 18, (s) => {
    s.part((p) =>
      p
        .poly(
          [
            [2, 11],
            [4, 4],
            [10, 1],
            [16, 4],
            [19, 11],
            [16, 17],
            [4, 17],
          ],
          stone,
        )
        .poly(
          [
            [4, 4],
            [10, 1],
            [15, 4],
            [9, 7],
          ],
          stone[4],
        )
        .line(9, 7, 7, 14, stone[1])
        .line(9, 7, 15, 9, stone[1])
        .shade(stone, rock(3))
        .detail((q) => q.line(9.5, 7.5, 7.5, 14, stone[3], 0.5).line(12, 12, 14, 15, stone[1], 0.5)),
    );
    if (metal)
      for (const [x, y, r] of [
        [6, 9, 2],
        [13, 7, 2.2],
        [11, 13, 2.4],
        [15, 13, 1.6],
      ] as const)
        s.ball(x + 0.3, y + 0.4, r + 0.5, r + 0.5, [INK, stone[0], stone[0], stone[1], stone[1]])
          .ball(x, y, r, r, metal)
          .set(x - 1, y - 1, metal[4])
          .detail((q) => q.rect(x - 1, y - 1, 0.5, 0.5, WHITE).line(x, y + 0.5, x + 0.5, y - 0.5, metal[4], 0.5));
  });

const THINGS: Record<string, (land: Land, look: Look, v: number) => Surface> = {
  b: (_, look, v) =>
    sprite(20, 15, (s) => {
      const leaf = look === 'snow' ? R.ice : look === 'hills' ? R.copper : look === 'marsh' ? R.moss : look === 'forest' ? R.pine : R.leaf;
      s.part((p) =>
        p
          .ball(6, 9, 5.5, 5, leaf)
          .ball(14, 9, 5.5, 5, leaf, -0.1)
          .ball(10, 6.5, 6.5, 6, leaf)
          .shade(leaf, foliage(v, look === 'snow' ? 3 : 1.9)),
      );
      for (let i = 0; i < 4; i++) {
        const [x, y] = [Math.round(4 + hash(i, v, 1) * 12), Math.round(4 + hash(i, v, 2) * 8)];
        // Berries in the snow, small blossoms elsewhere.
        if (look === 'snow') s.ball(x + 0.5, y + 0.5, 1, 1, R.red).rect(x, y, 0.5, 0.5, WHITE);
        else s.rect(x, y, 1, 0.5, leaf[4]).rect(x - 0.5, y + 0.5, 1, 0.5, leaf[4]);
      }
    }),
  r: (land) => boulder(land.rock === R.cream ? R.stone : land.rock),
  M: (land) => boulder(R.stone, land.metal),
  R: () => goods.runestone as Surface,
  s: () =>
    sprite(18, 14, (s) => {
      s.part((p) =>
        p
          .rect(3, 5, 12, 7, R.bark[2])
          .rect(3, 5, 3, 7, R.bark[3])
          .rect(12, 5, 3, 7, R.bark[1])
          .rect(1, 10, 4, 3, R.bark[2])
          .rect(13, 10, 4, 3, R.bark[1])
          .shade(R.bark, bark(5)),
      );
      s.ball(9, 5, 6, 3, [INK, R.wood[4], R.wood[4], R.wood[4], R.wood[4]])
        .ball(9, 5, 3, 1.4, [INK, R.wood[3], R.wood[3], R.wood[3], R.wood[3]])
        .shade(R.wood, (x, y) => (Math.sin(Math.hypot((x - 8.5) / 2, y - 4.5) * 6) < -0.35 ? -0.8 : 0));
    }),
  m: (_, look) =>
    look === 'marsh'
      ? sprite(16, 20, (s) => {
          for (const [x, h] of [
            [3, 13],
            [7, 18],
            [11, 15],
          ] as const)
            s.line(x, 19, x, 20 - h, R.moss[2])
              .rect(x, 19 - h, 2, 5, R.wood[2])
              .rect(x, 19 - h, 1, 5, R.wood[3])
              .detail((q) => q.rect(x + 0.5, 17 - h, 0.5, 2, R.moss[3]).rect(x + 1.5, 19.5 - h, 0.5, 4, R.wood[1]));
          s.line(5, 19, 1, 10, R.moss[3]).line(10, 19, 14, 9, R.moss[3]);
        })
      : sprite(18, 14, (s) => {
          for (const [x, y, r] of [
            [6, 5, 5],
            [13, 8, 3.6],
          ] as const) {
            s.part((p) => p.rect(x - 1, y, 3, 13 - y, R.cream[2]).shade(R.cream, (_, j) => (j < y + 5 ? -0.8 : 0)));
            s.part((p) => {
              p.ball(x + 0.5, y + 1, r, r, R.violet);
              p.clear(0, Math.floor(y + 2), 18, 14);
              p.ball(x - 0.5, y - 1.5, 0.9, 0.8, R.ice)
                .ball(x + 2.4, y - 0.4, 0.8, 0.7, R.ice)
                .ball(x + 0.6, y + 0.6, 0.6, 0.5, R.ice);
            });
          }
        }),
  P: (land, look) =>
    sprite(16, 30, (s) => {
      const p2 = look === 'oak' ? R.bark : look === 'snow' ? R.slate : land.rock === R.night ? R.slate : R.stone;
      s.part((p) =>
        p
          .rect(3, 5, 10, 21, p2[2])
          .rect(3, 5, 3, 21, p2[3])
          .rect(10, 5, 3, 21, p2[1])
          .shade(p2, (x, y) => (look === 'oak' ? bark(4)(x, y) : bricks(20, 7, 2)(x, y) * 0.9 + rock(9)(x, y)))
          .line(6, 12, 8, 17, p2[1], 0.5)
          .line(8, 17, 7, 20, p2[1], 0.5),
      );
      s.part((p) =>
        p
          .box(1, 1, 14, 5, p2)
          .shade(p2, rock(6))
          .detail((q) => q.rect(2, 4, 12, 0.5, p2[1]).rect(2, 4.5, 12, 0.5, p2[4])),
      );
      s.part((p) => p.box(1, 24, 14, 5, p2).shade(p2, rock(7)));
      if (look === 'snow') s.rect(1, 0, 14, 3, WHITE).set(3, 3, WHITE).set(9, 3, WHITE);
      if (look === 'marsh' || look === 'vault') s.rect(3, 18, 4, 2, R.moss[2]).rect(3, 20, 2, 3, R.moss[2]).rect(10, 8, 3, 1, R.moss[2]);
    }),
  x: (_, look, v) =>
    sprite(16, 17, (s) => {
      if (look === 'cellar' && v % 2)
        s.part((p) => {
          p.ball(8, 9, 7, 8, R.wood)
            .shade(R.wood, grain(false, 3))
            .rect(2, 4, 12, 1, R.iron[2])
            .rect(1, 12, 14, 1, R.iron[2])
            .detail((q) => q.rect(2, 4, 7, 0.5, R.iron[4]).rect(1, 12, 8, 0.5, R.iron[4]));
          for (const x of [5, 10]) p.line(x, 2, x, 16, R.wood[1], 0.5);
        });
      else
        s.part((p) =>
          p
            .box(1, 2, 14, 14, R.wood)
            .rect(1, 2, 14, 3, R.wood[3])
            .line(3, 6, 12, 14, R.wood[3], 1)
            .line(12, 6, 3, 14, R.wood[1])
            .rect(1, 2, 14, 1, R.wood[4])
            .shade(R.wood, grain(true, 8))
            .detail((q) => {
              for (const [x, y] of [
                [2, 6],
                [13, 6],
                [2, 14],
                [13, 14],
              ] as const)
                q.rect(x, y, 0.5, 0.5, R.iron[3]).rect(x, y + 0.5, 0.5, 0.5, INK);
              q.rect(1, 9, 14, 0.5, R.wood[1]);
            }),
        );
    }),
  k: () =>
    sprite(18, 26, (s) => {
      s.part((p) => p.box(1, 1, 16, 24, R.wood).shade(R.wood, grain(false, 5)));
      for (const y of [4, 11, 18]) {
        s.rect(3, y, 12, 5, R.wood[0]);
        [R.red, R.blue, R.gold, R.leaf, R.violet].forEach((c, i) =>
          s
            .rect(3 + i * 2.4, y + ((i + y) % 3 === 0 ? 1 : 0), 2, 5 - ((i + y) % 3 === 0 ? 1 : 0), c[2])
            .rect(3 + i * 2.4, y + ((i + y) % 3 === 0 ? 1 : 0), 0.5, 4, c[3])
            .rect(4.5 + i * 2.4, y + 1, 0.5, 4, c[1])
            .rect(3.5 + i * 2.4, y + 2, 1, 0.5, R.gold[3]),
        );
        s.rect(3, y + 5, 12, 0.5, R.wood[4]).rect(3, y, 12, 0.5, INK);
      }
    }),
};

const SHADOWLESS = new Set(['m', 'k']);

function paintThings(s: Surface, land: Land, look: Look, rows: string[], seed: number): void {
  rows.forEach((row, cy) => {
    [...row].forEach((c, cx) => {
      const [x, y] = [cx * CELL + 8, cy * CELL + 14];
      const v = Math.floor(hash(cx, cy, seed) * 100);
      if (c === 'f')
        for (let i = 0; i < 8; i++) {
          const [fx, fy] = [x - 7 + Math.floor(hash(i, v, 3) * 28) / 2, y - 11 + Math.floor(hash(i, v, 4) * 22) / 2];
          const colour = land.flowers[i % land.flowers.length] as Colour;
          const shade = blend(colour, land.ground[1], 0.3);
          s.rect(fx, fy, 0.5, 3, land.ground[1]).rect(fx + 0.5, fy + 1.5, 1, 0.5, land.ground[3]);
          s.rect(fx - 0.5, fy - 0.5, 1.5, 0.5, colour).rect(fx - 0.5, fy + 0.5, 1.5, 0.5, shade);
          s.rect(fx - 0.5, fy, 0.5, 0.5, colour)
            .rect(fx + 0.5, fy, 0.5, 0.5, shade)
            .rect(fx, fy - 1, 0.5, 0.5, colour)
            .rect(fx, fy, 0.5, 0.5, R.gold[4]);
        }
      if (c === 'i') {
        // Torches hang on the back wall.
        s.stamp(
          sprite(9, 16, (t) =>
            t
              .part((p) => p.rect(3, 7, 3, 7, R.wood[2]).rect(2, 6, 5, 2, R.iron[2]))
              .ball(4.5, 4, 2.6, 3.6, R.copper)
              .ball(4.5, 5, 1.4, 2, [INK, R.gold[4], R.gold[4], R.gold[4], R.gold[4]]),
          ),
          x - 5,
          7,
        );
        s.fill((px, py) => {
          const d = Math.hypot(px - x, (py - 16) * 1.2);
          return py < 7
            ? undefined
            : d < 7
              ? alpha(R.gold[4], 0.2)
              : d < 13
                ? alpha(R.gold[3], 0.13)
                : d < 21
                  ? alpha(R.gold[3], 0.08)
                  : d < 30
                    ? alpha(R.copper[3], 0.05)
                    : undefined;
        });
      }
      const tree = c === 'T' || c === 'W';
      const thing = tree ? land.tree(v) : THINGS[c]?.(land, look, v);
      if (!thing) return;
      const wobble = tree ? Math.round((hash(cx, cy, seed + 40) - 0.5) * 7) : 0;
      const foot = c === 'k' ? 34 : c === 'M' || c === 'R' ? y + 4 : y + (c === 'W' ? 2 : wobble / 2);
      const left = Math.round(x - thing.w / 2 + (c === 'W' ? 0 : wobble));
      if (!SHADOWLESS.has(c)) {
        const wide = thing.w * (tree ? 0.4 : 0.54);
        // Dark where it touches the ground, thinner further out.
        s.fill((px, py) => {
          const d = Math.hypot((px + 0.5 - x - (c === 'W' ? 0 : wobble) - 1) / wide, (py + 0.5 - foot + 0.5) / 3.8);
          return d < 0.72 ? alpha(INK, 0.36) : d < 1.04 ? alpha(INK, 0.2) : undefined;
        });
      }
      s.stamp(thing, left, Math.round(foot - thing.h));
    });
  });
}
