/**
 * What the places on the map of the world look like from very far away. Each
 * stands on its own foot; the painter of the map gives it ground and shadow.
 */
import { noise } from './noise.ts';
import { type Colour, INK, R, type Ramp, toneAt, WHITE } from './palette.ts';
import { FINE, Surface, softly, trim } from './surface.ts';
import { bark, bricks, foliage, grain, rock, type Texture } from './texture.ts';

type Point = readonly [x: number, y: number];
const flat = (c: Colour): Ramp => [c, c, c, c, c];
const drawn = (w: number, h: number, draw: (s: Surface) => void): Surface =>
  softly(() => {
    const s = new Surface(w, h, FINE);
    draw(s);
    return trim(s);
  });
const part = (s: Surface, draw: (p: Surface) => void, strength = 0.8): Surface => s.part(draw, true, strength);
/** Rows of roof tiles. */
const shingles =
  (w: number, h: number): Texture =>
  (x, y) =>
    bricks(w, h, 1)(x, y) * 0.7;

// ---- Trees and rocks, a finger high

export const roundTree = (ramp: Ramp, v: number, fruit?: Colour): Surface =>
  drawn(14, 16, (s) => {
    const big = 0.86 + (v % 4) * 0.08;
    part(s, (p) => p.rect(6, 10, 2, 5, R.bark[2]).rect(6, 10, 0.5, 5, R.bark[3]));
    part(s, (p) =>
      p
        .ball(4.4, 8.4, 3.6 * big, 3.2 * big, ramp)
        .ball(9.6, 8.6, 3.5 * big, 3 * big, ramp, -0.12)
        .ball(7, 5.6, 4.6 * big, 4.4 * big, ramp, 0.06)
        .shade(ramp, foliage(3 + v, 1.5)),
    );
    if (fruit)
      for (const [x, y] of [
        [4, 8.5],
        [7.5, 4.5],
        [9.5, 8],
        [6.5, 8.5],
      ] as const)
        s.rect(x, y, 1, 1, fruit).rect(x, y, 0.5, 0.5, WHITE);
  });
export const spruce = (snow: boolean, v: number): Surface =>
  drawn(12, 18, (s) => {
    const tall = 14 + (v % 3);
    part(s, (p) => p.rect(5.25, tall, 1.5, 3, R.bark[1]));
    part(s, (p) => {
      for (const [y, w] of [
        [tall - 12, 2.2],
        [tall - 9, 3.4],
        [tall - 5.6, 4.6],
      ] as const)
        p.poly(
          [
            [6, y],
            [6 + w, y + 6],
            [6, y + 5],
            [6 - w, y + 6],
          ],
          R.pine,
        );
    });
    if (!snow) return;
    for (const [y, w] of [
      [tall - 12, 1.6],
      [tall - 8.4, 2.8],
      [tall - 5, 3.8],
    ] as const)
      s.poly(
        [
          [6, y],
          [6 + w * 0.5, y + 2.6],
          [6 - w * 0.2, y + 2.2],
          [6 - w, y + 4.6],
        ],
        WHITE,
      ).line(6 + w * 0.7, y + 4, 6 + w, y + 5, R.ice[2], 0.5);
  });
export const willow = (v: number): Surface =>
  drawn(16, 15, (s) => {
    part(s, (p) => p.rect(7, 7, 2, 7, R.bark[2]));
    part(s, (p) => {
      p.ball(8, 5.4, 6.4, 4.4, R.moss);
      for (let i = 0; i < 7; i++) p.line(2.4 + i * 1.8, 6, 2 + i * 1.9, 9.6 + ((i * 3 + v) % 4), R.moss[i % 2 ? 2 : 3], 1);
    });
  });
export const boulder = (ramp: Ramp, snow: boolean, v: number): Surface =>
  drawn(12, 9, (s) => {
    part(s, (p) =>
      p
        .poly(
          [
            [1, 8.4],
            [2, 4.4],
            [4.4, 1.6 + (v % 2)],
            [8, 1.4],
            [10.6, 4.6],
            [11.4, 8.4],
          ],
          ramp,
        )
        .shade(ramp, rock(v)),
    );
    if (snow)
      s.poly(
        [
          [2.6, 4],
          [4.6, 1.6],
          [8, 1.4],
          [9.4, 3],
          [6.6, 3.4],
          [5, 4.4],
        ],
        WHITE,
      );
  });
/** A mountain with a sunny side, a side in the shade, and ribs running down from the top. */
export const peak = (w: number, h: number, ramp: Ramp, snow: number, v: number): Surface =>
  drawn(w, h + 1, (s) => {
    const top = w * (0.42 + (v % 3) * 0.05);
    const ridge = (y: number): number => top + (noise(3, y, 5, v) - 0.5) * 5 + (y / h) * w * 0.06;
    const left = (y: number): number => top - (top / h) * y * (0.86 + noise(9, y, 4, v + 1) * 0.3);
    const right = (y: number): number => top + ((w - top) / h) * y * (0.86 + noise(17, y, 4, v + 2) * 0.3);
    part(
      s,
      (p) =>
        p.fill((x, y) => {
          if (y > h || x < left(y) || x > right(y)) return undefined;
          const sunny = x < ridge(y);
          // Ribs: folds that start near the ridge and widen downwards.
          const across = (x - ridge(y)) / Math.max(2, y * 0.5);
          const fold = Math.sin(across * 6 + noise(x, y, 6, v + 3) * 5) * 0.55;
          const cold = y < h * snow + (noise(x, 2, 3.2, v + 5) - 0.5) * h * 0.34;
          if (cold && snow) return toneAt(R.ice, sunny ? 3.9 + fold * 0.3 : 2.3 + fold * 0.8);
          return toneAt(ramp, (sunny ? 2.9 : 1.2) + fold + (y / h) * -0.3 + (noise(x, y, 1.6, v + 4) - 0.5) * 0.7);
        }),
      0.4,
    );
  });

// ---- Buildings, with a lit window for whoever is on the way

const house = (s: Surface, x: number, y: number, w: number, roof: Ramp, h = 5): void => {
  part(s, (p) =>
    p
      .rect(x + 0.5, y - h, w - 1, h, R.cream[2])
      .rect(x + 0.5, y - h, 1, h, R.cream[3])
      .rect(x + w - 2, y - h, 1.5, h, R.cream[1]),
  );
  s.rect(x + w / 2 - 0.75, y - 3, 1.5, 3, R.wood[1]).rect(x + 1.5, y - h + 1.5, 1.5, 1.5, R.gold[4]);
  if (w > 9) s.rect(x + w - 3.5, y - h + 1.5, 1.5, 1.5, R.gold[3]);
  part(s, (p) =>
    p
      .poly(
        [
          [x + 1.6, y - h - 4.4],
          [x + w - 1.6, y - h - 4.4],
          [x + w + 0.6, y - h + 0.6],
          [x - 0.6, y - h + 0.6],
        ],
        roof,
      )
      .shade(roof, shingles(2, 1.6)),
  );
  s.line(x + 1.6, y - h - 4.4, x + w - 1.6, y - h - 4.4, roof[4], 0.5);
};
const chimney = (s: Surface, x: number, y: number, h: number): void =>
  void part(s, (p) => p.rect(x, y - h, 2.4, h, R.stone[2]).rect(x, y - h, 0.5, h, R.stone[3]));
const fence = (s: Surface, x: number, y: number, n: number): void => {
  s.rect(x, y - 2, n * 2.5, 0.5, R.wood[3]).rect(x, y - 1, n * 2.5, 0.5, R.wood[2]);
  for (let i = 0; i <= n; i++) s.rect(x + i * 2.5, y - 3, 0.5, 3, R.wood[3]).rect(x + i * 2.5 + 0.5, y - 3, 0.5, 3, R.wood[1]);
};
const logs = (s: Surface, x: number, y: number): void =>
  void part(s, (p) => {
    for (const [dx, dy] of [
      [0, 0],
      [3, 0],
      [6, 0],
      [1.5, -2.4],
      [4.5, -2.4],
    ] as const)
      p.ball(x + 1.6 + dx, y - 1.5 + dy, 1.6, 1.5, flat(R.wood[4])).ball(x + 1.6 + dx, y - 1.5 + dy, 0.8, 0.7, flat(R.wood[2]));
  });
const stump = (s: Surface, x: number, y: number): void => {
  part(s, (p) =>
    p
      .rect(x, y - 3, 4.4, 3, R.bark[2])
      .rect(x, y - 3, 1, 3, R.bark[3])
      .ball(x + 2.2, y - 3, 2.2, 1, flat(R.wood[4])),
  );
  part(s, (p) => p.line(x + 2, y - 4, x + 5, y - 8, R.wood[3], 0.5)).part((p) =>
    p.poly(
      [
        [x + 0.6, y - 5.6],
        [x + 3, y - 4.4],
        [x + 1.6, y - 3],
      ],
      R.iron,
    ),
  );
};
const ore = (s: Surface, x: number, y: number, gem: Ramp, stone: Ramp = R.stone): void => {
  part(s, (p) =>
    p
      .poly(
        [
          [x, y],
          [x + 1, y - 4],
          [x + 4, y - 6.4],
          [x + 8, y - 4.6],
          [x + 9, y],
        ],
        stone,
      )
      .shade(stone, rock(5)),
  );
  for (const [dx, dy] of [
    [2.4, -3],
    [5, -4.4],
    [5.6, -1.6],
  ] as const)
    part(s, (p) => p.ball(x + dx, y + dy, 1.2, 1.1, gem));
};
const pillar = (s: Surface, x: number, y: number, h: number, ramp: Ramp = R.stone, whole = true): void => {
  part(s, (p) =>
    p
      .rect(x, y - h, 2.6, h, ramp[2])
      .rect(x, y - h, 0.8, h, ramp[3])
      .rect(x + 2, y - h, 0.6, h, ramp[1]),
  );
  if (whole) part(s, (p) => p.rect(x - 0.6, y - h - 1.2, 3.8, 1.4, ramp[3]).rect(x - 0.6, y - 1, 3.8, 1.2, ramp[2]));
  else s.rect(x, y - h, 1, 1, 0).rect(x + 0.5, y - h - 0.5, 1, 0.5, ramp[3]);
};
/** A dark way in. */
const mouth = (s: Surface, x: number, y: number, w: number, h: number, frame: Ramp): void => {
  part(s, (p) => p.rect(x - w / 2 - 1, y - h * 0.6, w + 2, h * 0.6, frame[2]).ball(x, y - h * 0.6, w / 2 + 1, h * 0.55, frame));
  s.rect(x - w / 2, y - h * 0.6, w, h * 0.6, INK).ball(x, y - h * 0.6, w / 2, h * 0.42, flat(INK));
};
const water = (s: Surface, x: number, y: number, rx: number, ry: number, ramp: Ramp): void => {
  s.ball(x, y, rx + 0.8, ry + 0.8, flat(R.cream[1]))
    .ball(x, y, rx, ry, flat(ramp[2]))
    .ball(x - 0.4, y + 0.6, rx * 0.72, ry * 0.62, flat(ramp[1]));
  s.rect(x - rx * 0.5, y - ry * 0.4, rx * 0.5, 0.5, ramp[4]).rect(x + rx * 0.1, y + ry * 0.2, rx * 0.4, 0.5, ramp[3]);
};
const steam = (s: Surface, x: number, y: number, n = 3): void => {
  for (let i = 0; i < n; i++)
    s.ball(x + Math.sin(i * 1.9) * 1.6, y - i * 2.6, 1.3 + i * 0.45, 1.1 + i * 0.4, flat(i % 2 ? R.cream[4] : R.pewter[4]));
};
const cap = (s: Surface, x: number, y: number, r: number, ramp: Ramp): void => {
  part(s, (p) => p.rect(x - 0.75, y - 3, 1.5, 3, R.cream[3])).part((p) =>
    p.ball(x, y - 3.4, r, r * 0.8, ramp).erase((_, v) => v > y - 2.8),
  );
  s.rect(x - 1, y - 4.5, 0.5, 0.5, WHITE).rect(x + 0.5, y - 4, 0.5, 0.5, WHITE);
};
const put = (s: Surface, thing: Surface, x: number, foot: number): void => void s.stamp(thing, x - thing.w / 2, foot - thing.h);

/** By the name of the place. `door` is where light comes out of a dungeon once it is open. */
export const LANDMARKS: Record<string, { readonly picture: Surface; readonly door?: Point }> = {
  village: {
    picture: drawn(44, 30, (s) => {
      house(s, 15, 13, 11, R.gold);
      chimney(s, 22, 8, 6);
      steam(s, 23.4, 1.6, 1);
      house(s, 1, 19, 11, R.red);
      house(s, 31, 18, 11, R.teal);
      put(s, roundTree(R.leaf, 1), 28, 18);
      house(s, 9, 28, 12, R.blue, 5.4);
      house(s, 25, 28, 12, R.red, 5.4);
      fence(s, 1, 27, 3);
    }),
  },
  farm: {
    picture: drawn(34, 22, (s) => {
      for (const [x, y, w, soil, green, top] of [
        [1, 4, 14, R.wood[1], R.leaf[3], R.leaf[4]],
        [17, 4, 15, R.wood[2], R.gold[2], R.gold[4]],
        [3, 13, 14, R.wood[2], R.gold[2], R.gold[3]],
        [19, 13, 13, R.wood[1], R.leaf[2], R.red[3]],
      ] as const) {
        s.part((p) =>
          p.poly(
            [
              [x + 1.4, y],
              [x + w, y],
              [x + w - 1.4, y + 7],
              [x, y + 7],
            ],
            soil,
          ),
        );
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < w / 2 - 1.5; c++)
            s.rect(x + 1.6 + c * 2 - r * 0.3, y + 0.5 + r * 2.2, 1, 1.5, green).rect(
              x + 1.6 + c * 2 - r * 0.3,
              y + 0.5 + r * 2.2,
              0.5,
              0.5,
              top,
            );
      }
      part(s, (p) =>
        p
          .rect(15.5, 6, 1, 9, R.wood[2])
          .rect(12.5, 8, 7, 1, R.wood[3])
          .rect(14, 8, 4, 4, R.blue[2])
          .ball(16, 5.6, 1.6, 1.5, R.cream)
          .rect(13.5, 4, 5, 0.75, R.wood[1])
          .rect(14.8, 2.6, 2.4, 1.6, R.wood[1]),
      );
    }),
  },
  workshop: {
    picture: drawn(26, 26, (s) => {
      chimney(s, 17, 13, 11);
      steam(s, 18.4, 1.6, 1);
      part(s, (p) => p.rect(3, 13, 18, 10, R.stone[2]).shade(R.stone, bricks(3, 2, 2)));
      part(s, (p) =>
        p
          .poly(
            [
              [6, 6.6],
              [18, 6.6],
              [22.4, 13.6],
              [1.6, 13.6],
            ],
            R.slate,
          )
          .shade(R.slate, shingles(2.4, 1.8)),
      );
      part(s, (p) => p.rect(7, 16, 8, 7, R.copper[1]).ball(11, 16.4, 4, 2.4, flat(R.copper[1])));
      s.ball(11, 20, 3, 3, flat(R.copper[3])).ball(11, 21, 2, 2, flat(R.gold[4]));
      part(s, (p) =>
        p.poly(
          [
            [18.4, 19],
            [25, 19],
            [23.6, 21],
            [23, 23.6],
            [20.4, 23.6],
            [20, 21],
          ],
          R.iron,
        ),
      );
    }),
  },

  // ---- The Buttermeads
  'field-1': {
    picture: drawn(34, 25, (s) => {
      for (const [x, y] of [
        [7, 13],
        [17, 12],
        [27, 13],
        [6, 23],
        [28, 23],
      ] as const)
        put(s, roundTree(R.leaf, x, R.red[2]), x, y);
      part(s, (p) => p.ball(17, 21.6, 3, 2, R.wood)).part((p) => p.ball(17, 20.4, 2.4, 1.2, R.red));
    }),
  },
  'field-2': {
    picture: drawn(32, 22, (s) => {
      for (const [x, y, w] of [
        [6, 7, 20],
        [2, 13, 28],
      ] as const) {
        s.part((p) =>
          p.poly(
            [
              [x + 2, y - 4],
              [x + w - 2, y - 4],
              [x + w, y],
              [x, y],
            ],
            R.leaf[3],
          ),
        );
        part(s, (p) => p.rect(x, y, w, 3.4, R.stone[2]).shade(R.stone, bricks(3, 1.7, 3)));
        for (let i = 0; i < w / 3 - 1; i++)
          s.rect(x + 2.6 + i * 3, y - 2, 0.5, 1.5, R.gold[3]).rect(x + 2.6 + i * 3, y - 2.5, 0.5, 0.5, R.gold[4]);
      }
      part(s, (p) =>
        p
          .rect(15.5, 10, 1, 11, R.wood[2])
          .rect(11.5, 12.4, 9, 1, R.wood[3])
          .rect(13.6, 12.4, 4.8, 5, R.red[2])
          .ball(16, 10, 2, 1.8, R.cream)
          .rect(12.8, 8.2, 6.4, 0.8, R.wood[1])
          .rect(14.4, 6.4, 3.2, 2, R.wood[1]),
      );
      part(s, (p) =>
        p.ball(20.4, 11, 1.8, 1.2, R.night).poly(
          [
            [22, 10.6],
            [23.4, 11.2],
            [22, 11.6],
          ],
          R.gold[3],
        ),
      );
    }),
  },
  'field-3': {
    picture: drawn(34, 23, (s) => {
      water(s, 22, 18, 7.4, 3.6, R.blue);
      house(s, 3, 20, 12, R.copper, 7);
      // The wheel, and what falls off it.
      part(s, (p) => p.ball(17.4, 15, 5, 5, R.wood).erase((x, y) => Math.hypot(x - 17.4, y - 15) < 3.4));
      for (let i = 0; i < 4; i++)
        s.line(
          17.4 - Math.cos(i * 0.785) * 4,
          15 - Math.sin(i * 0.785) * 4,
          17.4 + Math.cos(i * 0.785) * 4,
          15 + Math.sin(i * 0.785) * 4,
          R.wood[3],
          0.5,
        );
      s.rect(21.6, 12, 0.5, 6, R.blue[4]).rect(22.6, 13, 0.5, 5, WHITE).rect(23.4, 14.6, 0.5, 3, R.blue[4]);
      put(s, roundTree(R.leaf, 2), 26, 14);
    }),
  },
  'hall-1': {
    picture: drawn(30, 22, (s) => {
      part(s, (p) =>
        p
          .ball(15, 20, 14, 15, R.leaf)
          .erase((_, y) => y > 21)
          .shade(R.leaf, foliage(4, 1.2)),
      );
      mouth(s, 15, 21, 7, 9.4, R.stone);
      part(s, (p) => p.rect(8.4, 18.4, 2, 3, R.stone[3]).rect(19.6, 18.4, 2, 3, R.stone[2]));
      // The king's own arms.
      part(s, (p) => p.ball(15, 8.6, 2.6, 2.3, R.violet)).part((p) =>
        p.poly(
          [
            [14, 6.6],
            [12.6, 3.8],
            [15, 5.4],
            [17.4, 3.8],
            [16, 6.6],
          ],
          R.leaf[3],
        ),
      );
    }),
    door: [15, 17],
  },
  'work-1': {
    picture: drawn(28, 19, (s) => {
      put(s, roundTree(R.leaf, 3), 6, 13);
      logs(s, 9, 18);
      stump(s, 1, 18);
      ore(s, 18.4, 18, R.copper);
    }),
  },

  // ---- Tanglewood
  'field-4': {
    picture: drawn(32, 25, (s) => {
      put(s, roundTree(R.pine, 1), 7, 15);
      put(s, roundTree(R.pine, 2), 24, 14);
      cap(s, 6, 21, 3.6, R.violet);
      cap(s, 13, 23.4, 4.4, R.red);
      cap(s, 19.6, 20.4, 3, R.violet);
      cap(s, 26, 23, 3.8, R.red);
    }),
  },
  'field-5': {
    picture: drawn(32, 20, (s) => {
      water(s, 16, 13, 14, 6, R.teal);
      for (const [x, y] of [
        [7, 11.4],
        [21, 10],
        [24.4, 15],
        [10, 16],
      ] as const)
        part(s, (p) => p.ball(x, y, 2.6, 1.3, R.leaf));
      part(s, (p) => p.ball(21, 8.8, 1.6, 1.4, R.pink)).part((p) => p.ball(9.6, 15, 1.4, 1.2, R.pink));
      for (const [x, y] of [
        [13.4, 9],
        [15.6, 12],
        [17.6, 15],
        [19, 18],
      ] as const)
        part(s, (p) => p.ball(x, y, 1.9, 1.1, R.stone));
      for (const x of [2, 4, 29]) s.line(x, 11, x, 5 + (x % 3), R.moss[3], 0.5).rect(x - 0.5, 4 + (x % 3), 1, 2.5, R.wood[2]);
    }),
  },
  'field-6': {
    picture: drawn(38, 27, (s) => {
      for (const [x, lean, h] of [
        [4, 7, 17],
        [13, 8, 21],
        [22, 6, 16],
      ] as const) {
        part(s, (p) =>
          p
            .poly(
              [
                [x, 25],
                [x + lean - 1, 25 - h],
                [x + lean + 1.4, 25 - h],
                [x + 3.4, 25],
              ],
              R.bark,
            )
            .shade(R.bark, bark(3)),
        );
        part(s, (p) =>
          p
            .ball(x + lean + 0.6, 25 - h, 4.6, 3.6, R.pine)
            .ball(x + lean + 3.4, 27 - h, 3, 2.4, R.pine)
            .shade(R.pine, foliage(x, 1.4)),
        );
      }
      // Two lights, close together, in the middle one.
      s.rect(16.6, 15, 1, 1, R.gold[4]).rect(18.6, 14.8, 1, 1, R.gold[4]);
    }),
  },
  'hall-2': {
    picture: drawn(34, 34, (s) => {
      part(s, (p) =>
        p
          .poly(
            [
              [8, 32],
              [11.4, 24],
              [11, 14],
              [22, 14],
              [21.4, 24],
              [25, 32],
            ],
            R.bark,
          )
          .shade(R.bark, bark(2)),
      );
      for (const [x0, x1] of [
        [9, 3],
        [24, 30],
      ] as const)
        part(s, (p) =>
          p.poly(
            [
              [x0, 28],
              [x1, 32.6],
              [x0 + (x1 > x0 ? -3 : 3), 32],
            ],
            R.bark,
          ),
        );
      part(s, (p) =>
        p
          .ball(8, 12, 7.4, 6.4, R.pine)
          .ball(25.4, 12, 7.4, 6.2, R.pine, -0.1)
          .ball(16.6, 7.6, 10, 7.4, R.pine)
          .shade(R.pine, foliage(5, 1.7)),
      );
      mouth(s, 16.6, 32, 6.4, 10.6, R.bark);
    }),
    door: [16.6, 27],
  },
  'work-2': {
    picture: drawn(28, 20, (s) => {
      put(s, roundTree(R.pine, 1), 21, 13);
      stump(s, 2, 19);
      logs(s, 9, 19);
      ore(s, 18, 19, R.iron, R.bark);
    }),
  },

  // ---- Kettle Hills
  'field-7': {
    picture: drawn(34, 24, (s) => {
      part(s, (p) =>
        p
          .poly(
            [
              [1, 22],
              [3, 9],
              [9, 6],
              [27, 5],
              [32, 9],
              [33, 22],
            ],
            R.bark,
          )
          .shade(R.bark, bricks(6, 4, 4)),
      );
      s.poly(
        [
          [3, 9],
          [9, 6],
          [27, 5],
          [32, 9],
          [22, 11],
          [10, 11],
        ],
        R.copper[3],
      )
        .line(3, 9, 10, 11, R.copper[4], 0.5)
        .line(10, 11, 22, 11, R.copper[4], 0.5);
      // The wind plays on these.
      for (const [x, y, r] of [
        [8, 16, 1.6],
        [14, 15, 2],
        [21, 16.4, 1.7],
        [27, 15, 1.4],
      ] as const)
        s.ball(x, y, r, r, flat(INK)).line(x - r, y - r * 0.6, x + r * 0.4, y - r, R.bark[4], 0.5);
      s.line(10, 3, 14, 3, R.cream[4], 0.5).line(17, 1, 23, 1, R.cream[4], 0.5);
    }),
  },
  'field-8': {
    picture: drawn(32, 24, (s) => {
      for (const [x, y, rx] of [
        [16, 9, 7],
        [12, 14, 9],
        [18, 19, 12],
      ] as const) {
        part(s, (p) => p.ball(x, y + 1, rx + 1.4, 4, R.cream));
        s.ball(x, y, rx, 2.8, flat(R.teal[3]))
          .ball(x, y + 0.4, rx * 0.7, 1.8, flat(R.teal[2]))
          .rect(x - rx * 0.5, y - 1, rx * 0.6, 0.5, WHITE);
      }
      steam(s, 13, 7.6, 3);
      steam(s, 22, 10, 2);
    }),
  },
  'field-9': {
    picture: drawn(34, 28, (s) => {
      part(s, (p) =>
        p
          .poly(
            [
              [1, 27],
              [4, 12],
              [10, 4],
              [24, 3],
              [31, 11],
              [33, 27],
              [24, 27],
              [22, 17],
              [17, 13],
              [12, 17],
              [10, 27],
            ],
            R.copper,
          )
          .shade(R.copper, rock(4)),
      );
      s.poly(
        [
          [10, 27],
          [12, 17],
          [17, 13],
          [22, 17],
          [24, 27],
        ],
        INK,
      );
      for (const [x, y] of [
        [14, 20],
        [19, 18],
        [17, 23],
      ] as const)
        s.rect(x, y, 0.5, 0.5, R.gold[4]).rect(x + 1.5, y, 0.5, 0.5, R.gold[4]);
      for (const [x, y] of [
        [4, 3],
        [28, 2],
      ] as const)
        s.line(x - 2, y - 1, x, y, R.violet[2], 0.5).line(x, y, x + 2, y - 1, R.violet[2], 0.5);
    }),
  },
  'hall-3': {
    picture: drawn(32, 28, (s) => {
      part(s, (p) =>
        p
          .poly(
            [
              [1, 26],
              [3, 12],
              [11, 3],
              [21, 3],
              [29, 12],
              [31, 26],
            ],
            R.bark,
          )
          .shade(R.bark, rock(6)),
      );
      s.rect(11, 14, 10, 12, INK);
      part(s, (p) =>
        p.rect(9, 12, 2.6, 14, R.wood[3]).rect(20.4, 12, 2.6, 14, R.wood[2]).rect(8, 10, 16, 3, R.wood[3]).shade(R.wood, grain(true, 2)),
      );
      s.line(13.4, 26, 14.6, 20, R.iron[2], 0.5).line(18.6, 26, 17.4, 20, R.iron[2], 0.5);
      steam(s, 24.6, 7, 3);
      part(s, (p) => p.box(24, 21, 6, 4, R.iron)).ball(27, 21, 2.4, 1.4, R.copper);
    }),
    door: [16, 20],
  },
  'work-3': {
    picture: drawn(28, 20, (s) => {
      put(s, roundTree(R.autumn, 2), 6, 14);
      logs(s, 8, 19);
      ore(s, 18, 19, R.blue, R.bark);
    }),
  },

  // ---- The Sunken Quarter
  'field-10': {
    picture: drawn(34, 22, (s) => {
      water(s, 17, 14, 15.6, 6.6, R.teal);
      part(s, (p) =>
        p
          .poly(
            [
              [1, 13],
              [12, 10.4],
              [12, 14],
              [1, 17],
            ],
            R.stone,
          )
          .shade(R.stone, bricks(3, 2, 2)),
      ).part((p) =>
        p
          .poly(
            [
              [19, 9.4],
              [33, 7],
              [33, 11],
              [19, 13],
            ],
            R.stone,
          )
          .shade(R.stone, bricks(3, 2, 2)),
      );
      for (const [x, y, h] of [
        [3, 12, 6],
        [10, 11, 8],
        [20, 10, 8],
        [29, 8, 6],
      ] as const)
        pillar(s, x, y, h);
      part(s, (p) => p.ball(15, 14, 2, 1.2, R.stone));
    }),
  },
  'field-11': {
    picture: drawn(36, 24, (s) => {
      water(s, 18, 16, 16.6, 7, R.teal);
      // Only the roofs are left, and somebody still keeps a light on.
      for (const [x, y, w, ramp] of [
        [3, 15, 10, R.red],
        [13, 12, 10, R.slate],
        [23, 15.6, 11, R.copper],
      ] as const) {
        part(s, (p) =>
          p
            .poly(
              [
                [x + 2, y - 5],
                [x + w - 2, y - 5],
                [x + w, y + 1.4],
                [x, y + 1.4],
              ],
              ramp,
            )
            .shade(ramp, shingles(2, 1.6)),
        );
        chimney(s, x + w - 3.6, y - 3.4, 4);
        s.rect(x - 0.5, y + 1.5, w + 1, 0.5, R.teal[4]);
      }
      part(s, (p) =>
        p.poly(
          [
            [14, 20],
            [21, 20],
            [19.6, 22],
            [15.4, 22],
          ],
          R.wood,
        ),
      );
    }),
  },
  'field-12': {
    picture: drawn(34, 24, (s) => {
      water(s, 17, 13, 16, 9.4, R.teal);
      part(s, (p) => p.ball(17, 13, 7, 4.4, R.moss));
      for (const [x0, y0, x1, y1] of [
        [1, 7, 11, 11],
        [33, 7, 23, 11],
        [2, 20, 11.6, 15.4],
        [32, 20, 22.4, 15.4],
      ] as const) {
        part(s, (p) => p.line(x0, y0 - 1, x1, y1 - 1, R.wood[3], 2));
        for (let i = 1; i < 5; i++) s.rect(x0 + ((x1 - x0) * i) / 5, y0 + ((y1 - y0) * i) / 5 - 1, 0.5, 2, R.wood[1]);
      }
      part(s, (p) => p.rect(16.5, 4, 1, 9, R.iron[1])).part((p) => p.rect(15.4, 2.4, 3.2, 3.4, R.gold[3]));
      s.rect(16, 3, 1, 2, WHITE);
    }),
  },
  'hall-4': {
    picture: drawn(32, 28, (s) => {
      water(s, 16, 22, 15, 5, R.teal);
      part(s, (p) => p.rect(5, 12, 22, 11, R.stone[2]).shade(R.stone, bricks(4, 2.4, 5)));
      part(s, (p) => p.ball(16, 12, 11, 9.4, R.teal).erase((_, y) => y > 12.4));
      s.line(9, 8, 12, 4.4, R.teal[4], 0.5);
      part(s, (p) => p.rect(4, 11.4, 24, 1.8, R.stone[3]));
      for (const x of [6.4, 23]) pillar(s, x, 23, 9.4);
      mouth(s, 16, 23, 6.4, 9.6, R.stone);
    }),
    door: [16, 19],
  },
  'work-4': {
    picture: drawn(28, 20, (s) => {
      put(s, willow(2), 7, 15);
      logs(s, 9, 19);
      ore(s, 18.4, 19, R.teal, R.slate);
    }),
  },

  // ---- Bellfrost
  'field-13': {
    picture: drawn(32, 27, (s) => {
      for (const [x, y, v] of [
        [16, 18, 2],
        [7, 21, 1],
        [25, 21, 2],
        [12, 26, 0],
        [21, 26, 1],
      ] as const)
        put(s, spruce(true, v), x, y);
    }),
  },
  'field-14': {
    picture: drawn(34, 25, (s) => {
      part(s, (p) =>
        p
          .poly(
            [
              [1, 23],
              [3, 17],
              [31, 17],
              [33, 23],
            ],
            R.slate,
          )
          .shade(R.slate, bricks(5, 3, 2)),
      );
      s.poly(
        [
          [3, 17],
          [6, 14.6],
          [28, 14.6],
          [31, 17],
        ],
        WHITE,
      );
      for (const [x, h, whole] of [
        [6, 12, true],
        [12.4, 8, false],
        [18.6, 13, true],
        [25, 10, true],
      ] as const) {
        pillar(s, x, 17, h, R.slate, whole);
        s.rect(x - 0.5, 17 - h - 1.5, 3.5, 0.75, WHITE);
      }
    }),
  },
  'field-15': {
    picture: drawn(30, 25, (s) => {
      for (let i = 0; i < 6; i++) {
        const w = 26 - i * 3.4;
        part(s, (p) => p.rect(15 - w / 2, 21 - i * 3, w, 3, R.slate[2]), 0.5);
        s.rect(15 - w / 2, 20.5 - i * 3, w, 1, WHITE).rect(15 - w / 2, 21.5 - i * 3, w, 0.5, R.ice[2]);
      }
      for (const x of [8.6, 19]) pillar(s, x, 8, 6, R.slate);
      s.ball(15, 3.4, 1.4, 1.4, flat(R.gold[4]));
    }),
  },
  'hall-5': {
    picture: drawn(24, 38, (s) => {
      part(s, (p) =>
        p
          .rect(5, 15, 14, 21, R.slate[2])
          .rect(5, 15, 3, 21, R.slate[3])
          .shade(R.slate, bricks(4, 2.6, 7)),
      );
      part(s, (p) => p.rect(4, 13, 16, 2.6, R.slate[3]));
      for (const x of [5, 16.4]) part(s, (p) => p.rect(x, 6, 2.6, 8, R.slate[2]).rect(x, 6, 0.8, 8, R.slate[3]));
      part(s, (p) =>
        p.poly(
          [
            [9.4, 12],
            [10.4, 7.4],
            [13.6, 7.4],
            [14.6, 12],
          ],
          R.gold,
        ),
      ).rect(11.5, 12, 1, 1, R.gold[1]);
      part(s, (p) =>
        p.poly(
          [
            [12, 0],
            [21, 7],
            [3, 7],
          ],
          R.slate,
        ),
      );
      s.poly(
        [
          [12, 0],
          [15, 2.6],
          [11, 3.4],
          [6, 6.4],
          [3, 7],
        ],
        WHITE,
      ).rect(4, 12.5, 16, 1, WHITE);
      s.rect(11, 18, 2, 3, R.night[1]);
      mouth(s, 12, 36, 5.6, 9, R.slate);
    }),
    door: [12, 32],
  },
  'work-5': {
    picture: drawn(28, 21, (s) => {
      put(s, spruce(true, 1), 6, 17);
      logs(s, 9, 20);
      ore(s, 18.4, 20, R.gold, R.slate);
    }),
  },
};
