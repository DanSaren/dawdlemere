/** Everything on the map of the world that can be pressed, and the marks on it. The ground is painted in world.ts. */
import { LANDMARKS } from '../landmarks.ts';
import { alpha, INK, R, type Ramp, toneAt, WHITE } from '../palette.ts';
import { FINE, Surface, softly, sprite } from '../surface.ts';

const flat = (c: number): Ramp => [c, c, c, c, c];

/**
 * What everything stands on that can be pressed: a round base with a coloured
 * rim, like the figures of a board game. The rim says how a fight would go.
 */
const base = (rx: number, rim: Ramp, top: Ramp = R.cream): Surface =>
  softly(() => {
    const ry = rx * 0.4;
    const [cx, cy] = [rx + 1.5, ry + 1.5];
    const s = new Surface(rx * 2 + 6, ry * 2 + 6.5, FINE);
    const inside = (x: number, y: number, r: number, dy = 0): boolean =>
      Math.hypot((x - cx) / (rx + r), (y - cy - dy) / (ry + r * 0.8)) < 1;
    return s.dots((i, j) => {
      const [x, y] = [(i + 0.5) / FINE, (j + 0.5) / FINE];
      const slant = ((x - cx) / rx + ((y - cy) / ry) * 1.4) / 2;
      if (inside(x, y, -2.6)) {
        // Where the rim keeps the light off.
        if (!inside(x, y, -2.6, 1)) return top[1];
        return slant > 0.55 ? toneAt(top, 2.4) : top[3];
      }
      if (inside(x, y, 0)) return toneAt(rim, slant < -0.5 ? 4 : slant < 0.15 ? 3 : 2);
      if (inside(x, y, 0, 1) || inside(x, y, 0, 2) || inside(x, y, 0, 2.5)) return toneAt(rim, slant < -0.1 ? 1.4 : 1);
      if (inside(x, y, 0.75) || inside(x, y, 0.75, 2.5)) return INK;
      return inside(x - 2, y, 0.75, 3.5) ? alpha(0x14203aff, 0.34) : undefined;
    });
  });
const DANGER = [R.leaf, R.gold, R.autumn, R.red] as const;
/** Half the width of a base: for a creature, for a dungeon, and for the village. */
export const BASES = { small: 13, large: 17, village: 22 } as const;
const bases = Object.fromEntries(
  Object.entries(BASES).flatMap(([size, rx]) => [
    ...(size === 'village' ? [] : DANGER.map((rim, i) => [`map-${size}-${i}`, base(rx, rim)])),
    ...(size === 'village' ? [] : [[`map-${size}-shut`, base(rx, R.slate, R.stone)]]),
    ...(size === 'small' ? [] : [[`map-${size}-home`, base(rx, R.blue)]]),
  ]),
);

/** Light that falls out of an open door, and a little way over the ground. */
const glow = (): Surface =>
  softly(() => {
    const s = new Surface(12, 14, FINE);
    s.ball(6, 11, 5.6, 2.2, flat(alpha(R.gold[3], 0.3)))
      .ball(6, 6.5, 2.7, 4.6, flat(R.copper[2]))
      .ball(6, 7.4, 2.1, 3.7, flat(R.copper[3]))
      .ball(6, 8.4, 1.4, 2.6, flat(R.gold[4]));
    return s;
  });

/** Buildings, and dungeons once dark and once with light in the door. */
const buildings = Object.fromEntries(
  Object.entries(LANDMARKS).flatMap(([name, { picture, door }]) => {
    if (!door) return [[`map-${name}`, picture]];
    const lit = softly(() => new Surface(picture.w, picture.h, FINE).stamp(picture, 0, 0).stamp(glow(), door[0] - 6, door[1] - 7.5));
    return [
      [`map-${name}`, picture],
      [`map-${name}-lit`, lit],
    ];
  }),
);

export const mapsigns: Record<string, Surface> = {
  ...bases,
  ...buildings,
  'map-bell': sprite(13, 14, (s) => {
    s.part((p) => p.ball(6.5, 11, 1.6, 1.5, R.wood));
    s.part((p) =>
      p.poly(
        [
          [5.4, 1.4],
          [7.6, 1.4],
          [9.8, 4],
          [10.4, 8],
          [12.4, 10.6],
          [0.6, 10.6],
          [2.6, 8],
          [3.2, 4],
        ],
        R.gold,
      ),
    );
    s.line(4.6, 3.6, 4, 8, WHITE, 0.5);
  }),
  // An axe and a pick, crossed: there is something to gather here.
  'map-tools': sprite(9, 9, (s) => {
    s.part((p) => p.line(1.5, 7.5, 6.5, 2.5, R.wood[3], 1).line(7.5, 7.5, 2.5, 2.5, R.wood[2], 1));
    s.part((p) =>
      p.poly(
        [
          [5.2, 0.6],
          [8.4, 1],
          [8.6, 4],
          [6.8, 3.4],
        ],
        R.iron,
      ),
    );
    s.part((p) => p.line(0.5, 4, 1.2, 1.6, R.iron[3], 1).line(1.2, 1.6, 4, 0.6, R.iron[2], 1));
  }),
  // A board with somebody's face on it.
  'map-notice': sprite(13, 17, (s) => {
    s.part((p) => p.rect(2, 4, 1.5, 12, R.wood[2]).rect(9.5, 4, 1.5, 12, R.wood[1]));
    s.part((p) => p.rect(0.5, 2, 12, 9, R.wood[3]).rect(0.5, 2, 12, 0.5, R.wood[4]));
    s.part((p) => p.rect(2.5, 3, 8, 7, R.cream[3]));
    s.rect(4, 4.5, 5, 1, R.red[2]).rect(5, 6.4, 1, 1, R.wood[1]).rect(7, 6.4, 1, 1, R.wood[1]).rect(5, 8.4, 3, 0.5, R.wood[1]);
  }),
};
