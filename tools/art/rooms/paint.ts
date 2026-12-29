import { alpha, type Colour, INK, METALS, mix, R, type Ramp, WHITE } from '../palette.ts';
import { goods } from '../sprites/goods.ts';
import { Surface as Canvas, type Surface, sprite } from '../surface.ts';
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

// ---- Smooth noise, the same on every machine

export const hash = (x: number, y: number, seed: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const smooth = (t: number): number => t * t * (3 - 2 * t);
export function noise(x: number, y: number, scale: number, seed: number): number {
  const [gx, gy] = [x / scale, y / scale];
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
  const [fx, fy] = [smooth(gx - ix), smooth(gy - iy)];
  const at = (a: number, b: number): number => hash(ix + a, iy + b, seed);
  return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
}

// ---- Trees

const roundTree =
  (leaf: Ramp, trunk: Ramp, fruit?: Colour) =>
  (v: number): Surface =>
    sprite(34, 38, (s) => {
      s.part((p) =>
        p.rect(14, 26, 6, 11, trunk[2]).rect(14, 26, 2, 11, trunk[3]).rect(18, 26, 2, 11, trunk[1]).rect(12, 35, 10, 2, trunk[1]),
      );
      s.part((p) => {
        p.ball(9, 20, 8, 7.5, leaf, -0.18).ball(25, 20, 8, 7.5, leaf, -0.22).ball(17, 23, 10, 7, leaf, -0.2);
        p.ball(17, 12, 12, 11, leaf);
        // Clumps of leaves, lit from the same side as the whole.
        for (let i = 0; i < 13; i++) {
          const [x, y] = [5 + hash(i, v, 5) * 23, 4 + hash(i, v, 6) * 21];
          const under = p.get(Math.round(x), Math.round(y));
          const step = leaf.indexOf(under);
          if (step > 0)
            p.line(x, y, x + 2, y, leaf[Math.min(4, step + 1)] as Colour).line(
              x - 1,
              y + 1,
              x,
              y + 1,
              leaf[Math.max(1, step - 1)] as Colour,
            );
        }
        if (fruit) for (let i = 0; i < 4; i++) p.rect(Math.round(7 + hash(i, v, 8) * 19), Math.round(8 + hash(i, v, 9) * 15), 2, 2, fruit);
      });
    });

const pineTree =
  (leaf: Ramp, trunk: Ramp, snow = false) =>
  (v: number): Surface =>
    sprite(30, 42, (s) => {
      s.part((p) => p.rect(13, 34, 4, 7, trunk[2]).rect(16, 34, 1, 7, trunk[1]));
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
              [15 + w * 0.5, y + h - 2],
              [15, y + h + 1],
              [15 - w * 0.5, y + h - 2],
              [15 - w, y + h],
            ],
            leaf[2],
          );
          p.fill((x, yy) => {
            if (!p.get(x, yy)) return undefined;
            const side = (x - 15) / Math.max(1, ((yy - y) / h) * w);
            if (snow && yy - y < h * 0.45 + ((x * 5 + v) % 3)) return side > 0.35 ? R.ice[2] : R.ice[4];
            return side > 0.3 ? leaf[1] : side < -0.45 ? leaf[3] : undefined;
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
        .rect(14, 35, 9, 2, R.bark[1]),
    );
    s.part((p) => {
      p.ball(18, 11, 14, 9, R.moss);
      for (let x = 3; x < 34; x += 2) {
        const drop = 8 + hash(x, v, 2) * 14;
        const c = x % 4 === 1 ? R.moss[2] : x > 22 ? R.moss[1] : R.moss[3];
        p.line(x, 11, x, 11 + drop, c);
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
    tree: roundTree(R.leaf, R.wood, R.red[2]),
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
  s.data.forEach((_, i) => {
    const [x, y] = [i % WIDTH, Math.floor(i / WIDTH)];
    if ((x * 7 + y * 31) % 97 === 0 && field(cell, '~', x, y, seed) > 0.8) spots.glints.push([x, y]);
  });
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

/** How much of a kind of ground there is at a pixel: blended between cells, ragged at the edge. */
function field(cell: (x: number, y: number) => string, kinds: string, x: number, y: number, seed: number, rag = 0.34): number {
  const [gx, gy] = [x / CELL - 0.5, y / CELL - 0.5];
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
  const [fx, fy] = [smooth(gx - ix), smooth(gy - iy)];
  const on = (a: number, b: number): number => (kinds.includes(cell(ix + a, iy + b)) ? 1 : 0);
  const v = (on(0, 0) * (1 - fx) + on(1, 0) * fx) * (1 - fy) + (on(0, 1) * (1 - fx) + on(1, 1) * fx) * fy;
  return v + (noise(x, y, 7, seed + 3) - 0.5) * rag;
}

function paintOutdoors(s: Surface, land: Land, look: Look, cell: (x: number, y: number) => string, seed: number): void {
  const tones = groundTones(land, look);
  const pathBase =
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
  const isWater = (x: number, y: number): boolean => field(cell, '~=', x, y, seed) > 0.5;
  const isPath = (x: number, y: number): boolean => field(cell, ',', x, y, seed + 9, 0.5) > 0.52;
  const isHigh = (x: number, y: number): boolean => field(cell, '#', x, y, seed + 17, 0.3) > 0.5;

  s.fill((x, y) => {
    const patch = noise(x, y, 26, seed) * 0.65 + noise(x, y, 9, seed + 1) * 0.35;
    let c = patch > 0.56 ? tones.patch : tones.base;
    if (isPath(x, y)) {
      c = noise(x, y, 5, seed + 4) > 0.66 ? mix(pathBase, WHITE, 0.14) : pathBase;
      if (!isPath(x, y - 1)) c = mix(pathBase, INK, 0.32);
      else if (!isPath(x, y + 1) || !isPath(x + 1, y) || !isPath(x - 1, y)) c = mix(pathBase, tones.dark, 0.35);
    }
    return c;
  });

  // Blades of grass, pebbles on the path, all in small clusters.
  for (let gy = 0; gy < 23; gy++)
    for (let gx = 0; gx < 34; gx++) {
      const x = Math.floor(gx * 7 + hash(gx, gy, seed) * 6);
      const y = Math.floor(gy * 7 + hash(gx, gy, seed + 1) * 6);
      const roll = hash(gx, gy, seed + 2);
      if (isPath(x, y)) {
        if (roll > 0.8) s.rect(x, y, 2, 1, mix(pathBase, INK, 0.25)).set(x, y - 1, mix(pathBase, WHITE, 0.3));
      } else if (roll > 0.52) {
        if (look === 'snow') s.line(x, y, x + 2 + Math.floor(roll * 3), y, tones.blade);
        else if (look === 'marsh' && roll > 0.85)
          s.rect(x, y, 4, 2, mix(tones.base, R.stone[2], 0.55)).rect(x, y, 4, 1, mix(tones.base, R.stone[3], 0.6));
        else
          s.set(x, y, tones.blade)
            .set(x + 2, y, tones.blade)
            .set(x + 1, y + 1, tones.blade)
            .set(x + (roll > 0.75 ? 0 : 2), y - 1, tones.blade);
      }
    }

  // Water: a cut bank above, foam along the edge, slow stripes on the deep.
  s.fill((x, y) => {
    if (!isWater(x, y))
      return isWater(x, y + 1) || isWater(x + 1, y) || isWater(x - 1, y) || isWater(x, y - 1) ? mix(tones.dark, INK, 0.35) : undefined;
    if (!isWater(x, y - 3)) return look === 'snow' ? R.ice[1] : mix(pathBase, INK, 0.45);
    if (!isWater(x, y - 4) || !isWater(x - 1, y) || !isWater(x + 1, y) || !isWater(x, y + 1)) return foam;
    const calm = field(cell, '~=', x, y, seed);
    const stripe = noise(x, y * 3.2, 11, seed + 6);
    return calm > 0.92 ? (stripe > 0.72 ? water : deep) : stripe > 0.8 ? mix(water, foam, 0.4) : water;
  });

  // Cliffs: a lighter top, a tall face with layers, a shadow at the foot.
  const FACE = 15;
  const rock = land.rock;
  s.fill((x, y) => {
    if (isHigh(x, y)) {
      const edge = !isHigh(x, y + 1) || !isHigh(x, y + 2);
      if (edge) return mix(rock[4], tones.patch, 0.35);
      if (!isHigh(x - 1, y) || !isHigh(x + 1, y) || !isHigh(x, y - 1)) return mix(rock[1], INK, 0.3);
      const v = noise(x, y, 10, seed + 21);
      return mix(look === 'snow' ? R.ice[3] : rock[3], tones.base, v > 0.55 ? 0.55 : 0.72);
    }
    for (let d = 1; d <= FACE; d++)
      if (isHigh(x, y - d)) {
        if (d === FACE) return mix(rock[0], INK, 0.4);
        const crack = noise(x * 2.2, y * 0.6, 6, seed + 22);
        const layer = (d + Math.floor(noise(x, 0, 14, seed) * 4)) % 6;
        return crack > 0.76 ? rock[0] : layer === 0 ? rock[3] : d > 10 ? rock[1] : crack < 0.3 ? mix(rock[2], rock[3], 0.4) : rock[2];
      }
    for (let d = FACE + 1; d <= FACE + 4; d++) if (isHigh(x, y - d)) return alpha(INK, 0.3);
    return undefined;
  });

  // Planks where the map asks for a bridge.
  for (let cy = 0; cy < 10; cy++)
    for (let cx = 0; cx < 15; cx++) {
      if (cell(cx, cy) !== '=') continue;
      const [x, y] = [cx * CELL, cy * CELL];
      const across = cell(cx - 1, cy) === '=' || cell(cx + 1, cy) === '=' || cell(cx - 1, cy) === ',' || cell(cx + 1, cy) === ',';
      for (let i = 0; i < 16; i += 4)
        if (across)
          s.rect(x + i, y + 1, 4, 14, R.wood[3])
            .rect(x + i, y + 1, 1, 14, R.wood[1])
            .rect(x + i + 1, y + 1, 3, 1, R.wood[4])
            .rect(x + i, y + 14, 4, 2, R.wood[0]);
        else
          s.rect(x + 1, y + i, 14, 4, R.wood[3])
            .rect(x + 1, y + i, 14, 1, R.wood[4])
            .rect(x + 1, y + i + 3, 14, 1, R.wood[1])
            .rect(x, y + i, 1, 4, R.wood[0])
            .rect(x + 15, y + i, 1, 4, R.wood[0]);
    }
}

function paintIndoors(s: Surface, land: Land, look: Look, cell: (x: number, y: number) => string, seed: number): void {
  const g = land.ground;
  const floor = look === 'workshop' ? mix(g[3], g[2], 0.35) : mix(g[2], g[1], look === 'belfry' ? 0.35 : 0.42);
  const planks = look === 'workshop' || look === 'oak' || look === 'cellar';
  const line = mix(floor, INK, 0.32);
  const wall = land.rock;
  s.fill((x, y) => {
    if (planks) {
      const row = Math.floor(y / 8);
      if (y % 8 === 7) return line;
      if ((x + row * 23) % 48 === 0) return line;
      return hash(row, Math.floor((x + row * 23) / 48), seed) > 0.6 ? mix(floor, g[3], 0.18) : y % 8 === 0 ? mix(floor, g[3], 0.2) : floor;
    }
    const [cx, cy] = [Math.floor(x / 16), Math.floor(y / 16)];
    if (x % 16 === 15 || y % 16 === 15) return line;
    const tone = hash(cx, cy, seed) > 0.65 ? mix(floor, g[3], 0.2) : (cx + cy) % 2 ? floor : mix(floor, INK, 0.07);
    return x % 16 === 0 || y % 16 === 0 ? mix(tone, g[3], 0.3) : tone;
  });
  if (!planks)
    for (let i = 0; i < 16; i++) {
      const [x, y] = [hash(i, 1, seed) * 200 + 20, hash(i, 2, seed) * 110 + 30];
      s.line(x, y, x + 4, y + 3, line).line(x + 4, y + 3, x + 6, y + 8, line);
    }

  // Water, or molten metal in the mine.
  const hot = look === 'mine';
  const [liquid, deep, edge] = hot ? [R.copper[3], R.copper[2], R.gold[4]] : [R.teal[2], R.teal[1], R.teal[4]];
  const wet = (x: number, y: number): boolean => cell(Math.floor(x / 16), Math.floor(y / 16)) === '~';
  s.fill((x, y) => {
    if (!wet(x, y)) return wet(x, y + 1) || wet(x + 1, y) || wet(x - 1, y) || wet(x, y - 1) ? mix(wall[0], INK, 0.4) : undefined;
    if (!wet(x, y - 5)) return !wet(x, y - 1) ? wall[3] : (x + Math.floor(y / 3) * 4) % 8 === 0 ? wall[0] : wall[1];
    if (!wet(x, y - 6)) return edge;
    return noise(x, y * 2.6, 9, seed + 6) > 0.68 ? liquid : deep;
  });

  // A seal or rug in the middle of the floor.
  const rug = land.metal;
  const onRug = (x: number, y: number): boolean => cell(Math.floor(x / 16), Math.floor(y / 16)) === 'o';
  s.fill((x, y) => {
    if (!onRug(x, y)) return undefined;
    const rim = !onRug(x - 1, y) || !onRug(x + 1, y) || !onRug(x, y - 1) || !onRug(x, y + 1);
    const inner = !onRug(x - 3, y) || !onRug(x + 3, y) || !onRug(x, y - 3) || !onRug(x, y + 3);
    if (look === 'workshop') return rim ? R.gold[2] : inner ? R.red[1] : (x + y) % 8 === 0 || (x - y + 240) % 8 === 0 ? R.red[1] : R.red[2];
    return rim ? alpha(rug[1], 0.9) : inner ? alpha(rug[2], 0.8) : alpha(rug[1], (x + y) % 6 < 1 ? 0.75 : 0.42);
  });

  // Walls: thick tops all around and a face of bricks at the back.
  const solid = (x: number, y: number): boolean => cell(Math.floor(x / 16), Math.floor(y / 16)) === '#';
  const top = mix(wall[1], INK, 0.55);
  s.fill((x, y) => {
    if (y < 16 || (solid(x, y) && !(x >= 11 && x < WIDTH - 11 && y < 150))) {
      if (y >= 6 && y < 26 && x >= 11 && x < WIDTH - 11) return undefined;
      return hash(Math.floor(x / 5), Math.floor(y / 4), seed) > 0.8 ? mix(top, wall[1], 0.35) : top;
    }
    return undefined;
  });
  s.fill((x, y) => {
    if (x < 11 || x >= WIDTH - 11 || y < 6 || y >= 28) return undefined;
    if (y === 6) return wall[3];
    if (y >= 26) return y === 26 ? mix(wall[0], INK, 0.5) : alpha(INK, 0.35);
    const row = Math.floor((y - 7) / 5);
    if ((y - 7) % 5 === 4) return wall[0];
    if ((x + row * 6) % 12 === 0) return wall[0];
    const v = hash(Math.floor((x + row * 6) / 12), row, seed);
    return (y - 7) % 5 === 0
      ? mix(wall[2], wall[3], 0.6)
      : v > 0.7
        ? mix(wall[2], wall[3], 0.3)
        : v < 0.2
          ? mix(wall[1], wall[2], 0.5)
          : wall[2];
  });
  s.rect(10, 6, 1, 146, mix(top, INK, 0.4))
    .rect(WIDTH - 11, 6, 1, 146, mix(top, INK, 0.4))
    .rect(11, 151, WIDTH - 22, 1, mix(top, INK, 0.4))
    .rect(11, 27, 3, 124, alpha(INK, 0.25));
  // Doorways where the path meets the wall.
  for (let cx = 0; cx < 15; cx++) {
    if (cell(cx, 0) === ',')
      s.rect(cx * 16 - 2, 8, 20, 18, wall[4])
        .rect(cx * 16, 10, 16, 17, INK)
        .rect(cx * 16 + 1, 22, 14, 5, mix(INK, floor, 0.4));
    if (cell(cx, 9) === ',')
      s.rect(cx * 16, 150, 16, 10, mix(floor, INK, 0.3))
        .rect(cx * 16 - 2, 150, 2, 10, wall[2])
        .rect(cx * 16 + 16, 150, 2, 10, wall[2]);
  }
}

// ---- Things that stand around

const boulder = (rock: Ramp, metal?: Ramp): Surface =>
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
          rock,
        )
        .poly(
          [
            [4, 4],
            [10, 1],
            [15, 4],
            [9, 7],
          ],
          rock[4],
        )
        .line(9, 7, 7, 14, rock[1])
        .line(9, 7, 15, 9, rock[1]),
    );
    if (metal)
      for (const [x, y, r] of [
        [6, 9, 2],
        [13, 7, 2.2],
        [11, 13, 2.4],
        [15, 13, 1.6],
      ] as const)
        s.ball(x, y, r, r, metal).set(x - 1, y - 1, metal[4]);
  });

const THINGS: Record<string, (land: Land, look: Look, v: number) => Surface> = {
  b: (_, look, v) =>
    sprite(20, 15, (s) => {
      const leaf = look === 'snow' ? R.ice : look === 'hills' ? R.copper : look === 'marsh' ? R.moss : look === 'forest' ? R.pine : R.leaf;
      s.part((p) => p.ball(6, 9, 5.5, 5, leaf).ball(14, 9, 5.5, 5, leaf, -0.1).ball(10, 6.5, 6.5, 6, leaf));
      for (let i = 0; i < 4; i++) s.set(4 + hash(i, v, 1) * 12, 4 + hash(i, v, 2) * 8, look === 'snow' ? R.red[2] : leaf[4]);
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
          .rect(13, 10, 4, 3, R.bark[1]),
      );
      s.ball(9, 5, 6, 3, [INK, R.wood[4], R.wood[4], R.wood[4], R.wood[4]]).ball(9, 5, 3, 1.4, [
        INK,
        R.wood[3],
        R.wood[3],
        R.wood[3],
        R.wood[3],
      ]);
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
              .rect(x, 19 - h, 1, 5, R.wood[3]);
          s.line(5, 19, 1, 10, R.moss[3]).line(10, 19, 14, 9, R.moss[3]);
        })
      : sprite(18, 14, (s) => {
          for (const [x, y, r] of [
            [6, 5, 5],
            [13, 8, 3.6],
          ] as const) {
            s.part((p) => p.rect(x - 1, y, 3, 13 - y, R.cream[2]));
            s.part((p) => {
              p.ball(x + 0.5, y + 1, r, r, R.violet);
              for (let j = Math.floor(y + 2); j < 14; j++) for (let i = 0; i < 18; i++) p.data[j * 18 + i] = 0;
              p.set(x - 1, y - 2, R.ice[3]).set(x + 2, y - 1, R.ice[3]);
            });
          }
        }),
  P: (land, look) =>
    sprite(16, 30, (s) => {
      const p2 = look === 'oak' ? R.bark : look === 'snow' ? R.slate : land.rock === R.night ? R.slate : R.stone;
      s.part((p) => p.rect(3, 5, 10, 21, p2[2]).rect(3, 5, 3, 21, p2[3]).rect(10, 5, 3, 21, p2[1]).line(6, 12, 8, 17, p2[1]));
      s.part((p) => p.box(1, 1, 14, 5, p2));
      s.part((p) => p.box(1, 24, 14, 5, p2));
      if (look === 'snow') s.rect(1, 0, 14, 3, WHITE).set(3, 3, WHITE).set(9, 3, WHITE);
      if (look === 'marsh' || look === 'vault') s.rect(3, 18, 4, 2, R.moss[2]).rect(3, 20, 2, 3, R.moss[2]).rect(10, 8, 3, 1, R.moss[2]);
    }),
  x: (_, look, v) =>
    sprite(16, 17, (s) => {
      if (look === 'cellar' && v % 2)
        s.part((p) => {
          p.ball(8, 9, 7, 8, R.wood).rect(2, 4, 12, 1, R.iron[2]).rect(1, 12, 14, 1, R.iron[2]);
          for (const x of [5, 10]) p.line(x, 2, x, 16, R.wood[1]);
        });
      else
        s.part((p) =>
          p
            .box(1, 2, 14, 14, R.wood)
            .rect(1, 2, 14, 3, R.wood[3])
            .line(3, 6, 12, 14, R.wood[3], 1)
            .line(12, 6, 3, 14, R.wood[1])
            .rect(1, 2, 14, 1, R.wood[4]),
        );
    }),
  k: () =>
    sprite(18, 26, (s) => {
      s.part((p) => p.box(1, 1, 16, 24, R.wood));
      for (const y of [4, 11, 18]) {
        s.rect(3, y, 12, 5, R.wood[0]);
        [R.red, R.blue, R.gold, R.leaf, R.violet].forEach((c, i) =>
          s.rect(3 + i * 2.4, y + ((i + y) % 3 === 0 ? 1 : 0), 2, 5 - ((i + y) % 3 === 0 ? 1 : 0), c[2]),
        );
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
        for (let i = 0; i < 6; i++) {
          const [fx, fy] = [x - 7 + Math.floor(hash(i, v, 3) * 14), y - 11 + Math.floor(hash(i, v, 4) * 11)];
          const colour = land.flowers[i % land.flowers.length] as Colour;
          s.rect(fx, fy, 1, 3, land.ground[1])
            .set(fx - 1, fy, colour)
            .set(fx + 1, fy, colour)
            .set(fx, fy - 1, colour)
            .set(fx, fy, R.gold[3]);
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
          return py < 7 ? undefined : d < 11 ? alpha(R.gold[3], 0.13) : d < 20 ? alpha(R.gold[3], 0.08) : undefined;
        });
      }
      const tree = c === 'T' || c === 'W';
      const thing = tree ? land.tree(v) : THINGS[c]?.(land, look, v);
      if (!thing) return;
      const wobble = tree ? Math.round((hash(cx, cy, seed + 40) - 0.5) * 7) : 0;
      const foot = c === 'k' ? 34 : c === 'M' || c === 'R' ? y + 4 : y + (c === 'W' ? 2 : wobble / 2);
      const left = Math.round(x - thing.w / 2 + (c === 'W' ? 0 : wobble));
      if (!SHADOWLESS.has(c)) {
        const wide = thing.w * (tree ? 0.36 : 0.52);
        s.fill((px, py) =>
          ((px - x - (c === 'W' ? 0 : wobble) - 1) / wide) ** 2 + ((py - foot + 1) / 3.6) ** 2 < 1 ? alpha(INK, 0.28) : undefined,
        );
      }
      s.stamp(thing, left, Math.round(foot - thing.h));
    });
  });
}
