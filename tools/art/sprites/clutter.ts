/**
 * Things people left lying about. None of them does anything; each of them
 * says that somebody lives here, or did. Where they stand is in rooms/decor.ts.
 */
import { noise } from '../noise.ts';
import { alpha, type Colour, INK, R, type Ramp, toneAt, WHITE } from '../palette.ts';
import { icon, type Surface, sprite } from '../surface.ts';
import { bark, bricks, dents, folds, foliage, fur, grain, rock } from '../texture.ts';

const flat = (c: Colour): Ramp => [c, c, c, c, c];
const post = (p: Surface, x: number, y: number, w: number, h: number, ramp: Ramp = R.wood): Surface =>
  p
    .rect(x, y, w, h, ramp[2])
    .rect(x, y, w * 0.3, h, ramp[3])
    .rect(x + w * 0.75, y, w * 0.25, h, ramp[1])
    .shade(ramp, grain(false, x + 3));
const keg = (p: Surface, x: number, y: number, rx: number, ry: number): Surface => {
  p.ball(x, y, rx, ry, R.wood).shade(R.wood, grain(false, 7));
  for (const d of [-0.55, 0.5])
    p.rect(x - rx * 0.92, y + d * ry - 0.5, rx * 1.84, 1, R.iron[2]).rect(x - rx * 0.9, y + d * ry - 0.5, rx, 0.5, R.iron[3]);
  return p;
};

/** Held in the hand, pointing to the upper right like every tool. */
export const inHand: Record<string, Surface> = {
  'held-ladle': icon((s) => {
    s.part((p) => p.line(3, 12, 11, 4, R.wood[3], 1)).part((p) =>
      p.ball(12.4, 3.4, 2.8, 2.6, R.iron).ball(12.6, 3, 1.6, 1.4, flat(R.iron[1])),
    );
  }),
  'held-pan': icon((s) => {
    s.part((p) => p.line(3, 12, 7, 8, R.wood[2], 1)).part((p) =>
      p.ball(10.6, 5, 4.6, 3.6, R.slate).ball(10.6, 4.6, 3.4, 2.4, flat(R.slate[1])),
    );
  }),
};
/** Grass that comes up in front of whoever stands in it. */
export const footing: Record<string, Surface> = Object.fromEntries(
  (
    [
      ['meadow', R.leaf],
      ['forest', R.pine],
      ['hills', R.copper],
      ['marsh', R.moss],
      ['snow', R.ice],
    ] as const
  ).map(([look, ramp], n) => [
    `foot-${look}`,
    sprite(
      15,
      5,
      (s) => {
        for (let x = 0; x < 30; x++) {
          const edge = Math.abs(x - 14.5) / 15;
          const high = look === 'snow' ? 2 + Math.round((1 - edge) * 2) : Math.round(noise(x * 1.7, n * 9, 1.6, 3) * 8 - edge * 3);
          for (let j = 0; j < high; j++)
            s.dot(x, 9 - j, toneAt(ramp, look === 'snow' ? (j === high - 1 ? 4 : 3) : j < 2 ? 1.5 : j === high - 1 ? 3 : 2));
        }
      },
      false,
    ),
  ]),
);

export const clutter: Record<string, Surface> = {
  // ---- Farms and gardens
  fence: sprite(24, 13, (s) => {
    s.part((p) => {
      for (const y of [4, 8])
        p.rect(0, y, 24, 2, R.wood[2])
          .rect(0, y, 24, 0.5, R.wood[4])
          .rect(0, y + 1.5, 24, 0.5, R.wood[1]);
      p.shade(R.wood, grain(true, 3));
    });
    for (const x of [3, 18]) s.part((p) => post(p, x, 1, 3, 11).rect(x, 0.5, 3, 1, R.wood[4]));
  }),
  fencegap: sprite(24, 13, (s) => {
    s.part((p) => p.line(4, 5, 17, 11, R.wood[2], 1.5).rect(3, 8, 8, 1.5, R.wood[2]).shade(R.wood, grain(true, 5)));
    s.part((p) => post(p, 3, 1, 3, 11).rect(3, 0.5, 3, 1, R.wood[4]));
    s.part((p) =>
      p
        .poly(
          [
            [17, 12],
            [18, 3],
            [21, 2],
            [21, 12],
          ],
          R.wood,
        )
        .shade(R.wood, grain(false, 5)),
    );
  }),
  signpost: sprite(20, 22, (s) => {
    s.part((p) => post(p, 8.5, 4, 3, 18));
    s.part((p) =>
      p
        .poly(
          [
            [2, 3],
            [15, 3],
            [19, 6],
            [15, 9],
            [2, 9],
          ],
          R.wood[3],
        )
        .shade(R.wood, grain(true, 2)),
    );
    s.part((p) =>
      p
        .poly(
          [
            [18, 10],
            [6, 10],
            [2, 12.5],
            [6, 15],
            [18, 15],
          ],
          R.wood[2],
        )
        .shade(R.wood, grain(true, 9)),
    );
    s.detail(() =>
      s
        .rect(5, 5, 4, 0.5, R.wood[0])
        .rect(5, 6.5, 6, 0.5, R.wood[0])
        .rect(8, 12, 7, 0.5, R.wood[0])
        .rect(3.5, 4, 0.5, 0.5, R.iron[3])
        .rect(16, 11, 0.5, 0.5, R.iron[3]),
    );
  }),
  lamppost: sprite(12, 30, (s) => {
    s.part((p) => post(p, 5, 9, 2, 20, R.slate).rect(3.5, 27, 5, 2, R.slate[1]));
    s.part((p) => p.rect(2.5, 3, 7, 7, R.gold[1]).rect(3.5, 4, 5, 5, R.gold[4]).rect(5.5, 4, 1, 5, R.gold[3]));
    s.part((p) =>
      p.poly(
        [
          [1, 3.5],
          [6, 0],
          [11, 3.5],
        ],
        R.slate,
      ),
    );
  }),
  well: sprite(26, 30, (s) => {
    s.part((p) => post(p, 4, 6, 2, 16).rect(20, 6, 2, 16, R.wood[1]));
    s.part((p) => p.ball(13, 21, 10.5, 4, flat(R.stone[1])).ball(13, 21, 8, 2.8, flat(INK)));
    s.part((p) =>
      p
        .rect(2.5, 21, 21, 8, R.stone[2])
        .shade(R.stone, bricks(5, 2.7, 4))
        .clear(2, 28, 1.5, 2)
        .clear(22.5, 28, 1.5, 2),
    );
    s.part((p) => p.ball(13, 21, 10.5, 1.4, R.stone));
    s.line(13, 7, 13, 17, R.cream[2], 0.5).part((p) =>
      p.rect(11, 15, 4, 4, R.wood[2]).rect(11, 16, 4, 0.5, R.iron[3]).rect(11, 15, 1, 4, R.wood[3]),
    );
    s.part((p) =>
      p
        .poly(
          [
            [0, 8],
            [13, 0],
            [26, 8],
          ],
          R.red,
        )
        .shade(R.red, (x, y) => ((y * 1.2 + x * 0) % 2.4 < 0.6 ? -0.9 : Math.sin(x * 2 + Math.floor(y / 2) * 2) > 0.8 ? -0.5 : 0)),
    );
  }),
  bench: sprite(24, 13, (s) => {
    s.part((p) => p.rect(1, 1, 22, 2, R.wood[3]).rect(1, 4, 22, 2, R.wood[2]).shade(R.wood, grain(true, 4)));
    s.part((p) => p.rect(0.5, 7, 23, 2.5, R.wood[3]).rect(0.5, 9, 23, 0.5, R.wood[1]).shade(R.wood, grain(true, 8)));
    s.part((p) => p.rect(2, 9.5, 2, 3, R.wood[1]).rect(20, 9.5, 2, 3, R.wood[1]));
  }),
  barrel: sprite(13, 16, (s) => s.part((p) => keg(p, 6.5, 8.5, 5.8, 7).ball(6.5, 2.4, 4, 1.2, flat(R.wood[1])))),
  rainbarrel: sprite(13, 16, (s) => {
    s.part((p) => keg(p, 6.5, 8.5, 5.8, 7).ball(6.5, 2.6, 4.4, 1.5, flat(R.blue[2])));
    s.rect(4, 2, 3, 0.5, R.blue[4]);
  }),
  bucket: sprite(9, 9, (s) => {
    s.part((p) =>
      p
        .poly(
          [
            [1, 2],
            [8, 2],
            [7, 9],
            [2, 9],
          ],
          R.iron,
        )
        .rect(1, 2, 7, 1, R.iron[4]),
    );
    s.line(1.5, 2, 4, 0, R.iron[1], 0.5).line(5, 0, 7.5, 2, R.iron[1], 0.5).rect(2, 2.5, 5, 0.5, R.blue[2]);
  }),
  barrow: sprite(26, 15, (s) => {
    s.part((p) => p.line(0, 6, 8, 8, R.wood[2], 1.5).line(17, 11, 22, 13, R.wood[1], 1.5).rect(9, 10, 2, 4, R.wood[1]));
    s.part((p) =>
      p.ball(15, 5, 6, 3, R.leaf).ball(11, 5, 3, 2.4, R.copper).ball(18, 4.4, 2.6, 2.4, R.copper).shade(R.leaf, foliage(3, 1.4)),
    );
    s.part((p) =>
      p
        .poly(
          [
            [6, 5],
            [23, 5],
            [20, 11],
            [9, 11],
          ],
          R.wood,
        )
        .shade(R.wood, grain(true, 4)),
    );
    s.part((p) => p.ball(22, 11.5, 3, 3, R.iron).ball(22, 11.5, 1.4, 1.4, flat(R.wood[1])));
  }),
  hay: sprite(20, 14, (s) => {
    s.part((p) => p.ball(10, 9, 9.5, 5.5, R.gold).ball(10, 6, 6.5, 5, R.gold).shade(R.gold, fur(4, 1.4)).clear(0, 13, 20, 2));
    s.detail(() => {
      for (const [x, y, a, b] of [
        [2, 6, -1, -2],
        [16, 5, 2, -2],
        [9, 1.5, -1, -1.5],
        [18, 11, 1.5, 0.5],
        [1.5, 12, -1.5, 0.5],
      ] as const)
        s.line(x, y, x + a, y + b, R.gold[3], 0.5);
      s.line(12, 0, 17, 10, R.wood[3], 0.5).line(12.5, 0, 17.5, 10, R.wood[1], 0.5);
    });
  }),
  laundry: sprite(44, 24, (s) => {
    s.part((p) => post(p, 1, 2, 2, 22).rect(41, 2, 2, 22, R.wood[2]));
    s.detail(() => {
      for (let x = 2; x < 42; x += 0.5) s.rect(x, 3.5 + Math.sin(((x - 2) / 40) * Math.PI) * 2, 0.5, 0.5, R.cream[3]);
    });
    s.part((p) =>
      p
        .poly(
          [
            [6, 4.5],
            [16, 5],
            [15.5, 16],
            [11, 15],
            [6.5, 16.5],
          ],
          R.cream,
        )
        .shade(R.cream, folds(11, -8, 14, 2)),
    );
    s.part((p) =>
      p
        .poly(
          [
            [19, 5.4],
            [26, 5.6],
            [26.5, 11],
            [24, 11],
            [24, 17],
            [21, 17],
            [21, 11],
            [18.5, 11],
          ],
          R.red,
        )
        .shade(R.red, folds(22, -8, 12, 3)),
    );
    s.part((p) =>
      p.rect(30, 5, 3, 7, R.blue[2]).rect(30, 5, 1, 7, R.blue[3]).rect(35, 4.7, 3, 7, R.gold[2]).rect(35, 4.7, 1, 7, R.gold[3]),
    );
  }),
  basket: sprite(13, 11, (s) => {
    s.part((p) => p.ball(6.5, 4, 4.6, 4, R.wood).erase((x, y) => Math.hypot((x - 6) / 3.6, (y - 3.8) / 3.2) < 1));
    s.part((p) => p.ball(4, 5, 2, 2, R.red).ball(7, 4.4, 2.1, 2.1, R.red).ball(9.4, 5.2, 1.8, 1.8, R.leaf));
    s.part((p) =>
      p
        .poly(
          [
            [1, 5.5],
            [12, 5.5],
            [10.5, 11],
            [2.5, 11],
          ],
          R.wood[3],
        )
        .shade(R.wood, (x, y) => ((Math.floor(x) + Math.floor(y)) % 2 ? -0.7 : 0.3)),
    );
  }),
  blanket: sprite(30, 16, (s) =>
    s.part((p) => {
      p.poly(
        [
          [5, 1],
          [29, 2],
          [25, 15],
          [1, 13],
        ],
        R.red[2],
      );
      p.fill((x, y) => {
        if (!p.get(x, y)) return undefined;
        const [a, b] = [Math.floor((x + y * 0.35) / 3), Math.floor(y / 3)];
        return a % 2 && b % 2 ? R.red[1] : a % 2 || b % 2 ? R.red[2] : R.cream[3];
      });
    }),
  ),
  pie: sprite(10, 6, (s) => {
    s.part((p) => p.ball(5, 3.6, 4.6, 2.4, R.iron).ball(5, 2.6, 4, 2, R.copper));
    s.detail(() => s.line(3, 2, 7, 3, R.copper[1], 0.5).line(7, 2, 3, 3, R.copper[1], 0.5));
  }),
  scarecrow: sprite(24, 32, (s) => {
    s.part((p) => post(p, 11, 10, 2, 22).rect(1, 13, 22, 2, R.wood[2]).shade(R.wood, grain(true, 3)));
    s.part((p) =>
      p
        .poly(
          [
            [4, 11],
            [20, 11],
            [21, 16],
            [16, 16],
            [17, 25],
            [14, 24],
            [12, 26],
            [9, 24],
            [7, 25],
            [8, 16],
            [3, 16],
          ],
          R.blue,
        )
        .shade(R.blue, folds(12, 0, 11, 4)),
    );
    s.part((p) => p.ball(12, 7, 4, 4, R.cream).shade(R.cream, fur(2, 0)));
    s.part((p) => p.ball(12, 4.4, 7, 1.6, R.wood).ball(12, 2.6, 3.6, 2.8, R.wood));
    s.detail(() => {
      s.rect(10, 6.5, 1, 1, INK)
        .rect(13, 6.5, 1, 1, INK)
        .line(10, 9, 14, 9, R.wood[1], 0.5)
        .rect(11, 8.5, 0.5, 1, R.wood[1])
        .rect(13, 8.5, 0.5, 1, R.wood[1]);
      for (const x of [0.5, 21.5])
        for (const d of [0, 1, 2]) s.line(x + 0.5, 14 + d * 0.5, x + (x < 5 ? -0.5 : 1.5), 12.5 + d * 1.5, R.gold[3], 0.5);
      s.rect(14, 18, 2, 2, R.red[2]).rect(14, 18, 2, 0.5, R.red[3]);
    });
  }),
  crow: sprite(11, 9, (s) => {
    s.part((p) =>
      p
        .ball(5, 5, 3.4, 2.6, R.night)
        .ball(8, 2.8, 2, 1.9, R.night)
        .poly(
          [
            [0, 4],
            [4, 4],
            [2, 7],
          ],
          R.night[2],
        ),
    );
    s.rect(9.5, 2.5, 1.5, 0.5, R.gold[2]).rect(8, 2, 0.5, 0.5, WHITE).rect(4.5, 7.5, 0.5, 1.5, R.gold[1]).rect(6, 7.5, 0.5, 1.5, R.gold[1]);
  }),
  molehill: sprite(14, 8, (s) => {
    s.part((p) =>
      p
        .ball(7, 6, 6.6, 5, R.hair)
        .shade(R.hair, (x, y) => (noise(x, y, 1.3, 4) > 0.6 ? 0.8 : noise(x, y, 1.3, 4) < 0.34 ? -0.7 : 0))
        .clear(0, 7, 14, 2),
    );
    s.detail(() => s.ball(7, 2.6, 1.8, 1, flat(R.hair[0])));
  }),
  mole: sprite(12, 9, (s) => {
    s.part((p) => p.ball(6, 7, 5.8, 3, R.hair));
    s.part((p) => p.ball(6, 4.5, 3, 3.2, R.slate).ball(6, 4.8, 0.9, 0.7, R.pink));
    s.rect(4, 3, 1, 0.5, INK).rect(7, 3, 1, 0.5, INK).rect(3, 6.5, 1.5, 1, R.pink[2]).rect(7.5, 6.5, 1.5, 1, R.pink[2]);
  }),
  apples: sprite(14, 6, (s) => {
    for (const [x, y, r] of [
      [2.5, 3, R.red],
      [7, 4, R.red],
      [11, 2.6, R.leaf],
    ] as const)
      s.part((p) => p.ball(x, y, 1.9, 1.8, r).rect(x, y - 2, 0.5, 1, R.wood[1]));
  }),
  logs: sprite(24, 14, (s) => {
    for (const [x, y] of [
      [5, 10],
      [12, 10],
      [19, 10],
      [8.5, 5],
      [15.5, 5],
    ] as const)
      s.part((p) =>
        p
          .ball(x, y, 3.6, 3.4, R.bark)
          .ball(x, y, 2.6, 2.4, flat(R.wood[4]))
          .shade(R.wood, (i, j) => (Math.sin(Math.hypot(i - x + 0.5, j - y + 0.5) * 5) < -0.2 ? -0.7 : 0)),
      );
  }),
  chopblock: sprite(17, 16, (s) => {
    s.part((p) =>
      p
        .rect(2, 7, 12, 8, R.bark[2])
        .rect(2, 7, 3, 8, R.bark[3])
        .rect(11, 7, 3, 8, R.bark[1])
        .shade(R.bark, bark(3))
        .ball(8, 7, 6, 2.4, flat(R.wood[4])),
    );
    s.shade(R.wood, (x, y) => (Math.sin(Math.hypot((x - 7.5) / 2.2, y - 6.5) * 5) < -0.3 ? -0.8 : 0));
    s.part((p) => p.line(9, 6, 14, 0, R.wood[2], 1)).part((p) =>
      p.poly(
        [
          [6, 3],
          [10, 5],
          [8, 8.5],
          [5, 6],
        ],
        R.iron,
      ),
    );
  }),
  flowerpots: sprite(20, 13, (s) => {
    for (const [x, c, y] of [
      [4, R.pink, 0],
      [10, R.gold, 1.5],
      [16, R.violet, 0.5],
    ] as const) {
      s.part((p) => p.ball(x, 5 + y, 3.2, 2.8, R.leaf).shade(R.leaf, foliage(x, 1.3)));
      s.detail(() => {
        for (const [a, b] of [
          [-1.5, 4],
          [0.5, 3],
          [1.5, 5],
          [-0.5, 5.5],
        ] as const)
          s.rect(x + a, b + y, 1, 1, c[3]).rect(x + a, b + y, 0.5, 0.5, c[4]);
      });
      s.part((p) =>
        p
          .poly(
            [
              [x - 2.6, 7.5 + y],
              [x + 2.6, 7.5 + y],
              [x + 1.8, 12 + y * 0.6],
              [x - 1.8, 12 + y * 0.6],
            ],
            R.copper,
          )
          .rect(x - 2.6, 7.5 + y, 5.2, 1, R.copper[3]),
      );
    }
  }),
  plotpegs: sprite(36, 16, (s) => {
    // Somebody has marked where a house might go.
    for (const [x, y] of [
      [1, 2],
      [33, 2],
      [1, 10],
      [33, 10],
    ] as const)
      s.part((p) => post(p, x, y, 1.5, 5));
    s.detail(() => {
      s.line(2, 3, 34, 3, R.cream[2], 0.5)
        .line(2, 11, 34, 11, R.cream[3], 0.5)
        .line(1.5, 3, 1.5, 11, R.cream[2], 0.5)
        .line(34, 3, 34, 11, R.cream[2], 0.5);
      s.rect(17, 3.5, 2, 2, R.red[2]).rect(17, 11.5, 2, 2, R.red[2]);
    });
  }),
  cat: sprite(15, 12, (s) => {
    s.part((p) => p.line(1.5, 7, 0.5, 2, R.copper[2], 1.5));
    s.part((p) => p.ball(6, 8.4, 4.8, 3.2, R.copper).shade(R.copper, (x) => (Math.sin(x * 2.6) < -0.5 ? -0.9 : 0)));
    s.part((p) =>
      p
        .ball(11, 5.6, 2.9, 2.6, R.copper)
        .poly(
          [
            [8.4, 4.4],
            [8.8, 1.4],
            [10.8, 3.4],
          ],
          R.copper[2],
        )
        .poly(
          [
            [11.4, 3.4],
            [13.4, 1.4],
            [13.8, 4.4],
          ],
          R.copper[2],
        ),
    );
    s.rect(9.7, 5, 1, 0.5, INK)
      .rect(12, 5, 1, 0.5, INK)
      .rect(11, 6.2, 0.7, 0.5, R.pink[2])
      .rect(4, 11, 1.5, 1, R.cream[3])
      .rect(8, 11, 1.5, 1, R.cream[3]);
  }),
  boat: sprite(34, 17, (s) => {
    s.part((p) =>
      p
        .poly(
          [
            [1, 6],
            [33, 6],
            [29, 16],
            [6, 16],
          ],
          R.wood,
        )
        .shade(R.wood, (x, y) => ((y + 1) % 3 < 0.6 ? -1 : 0) + grain(true, 5)(x, y)),
    );
    s.part((p) => p.ball(17, 6.4, 15.4, 2.6, flat(R.wood[1])).ball(17, 7, 13.6, 1.8, flat(R.wood[0])));
    s.part((p) => p.rect(9, 5.5, 3, 2.5, R.wood[3]).rect(21, 5.5, 3, 2.5, R.wood[3]));
    s.part((p) => p.line(12, 6, 31, 0, R.wood[3], 1).ball(31.5, 1, 2.2, 1.2, R.wood));
  }),
  buoy: sprite(9, 13, (s) => {
    s.part((p) => p.ball(4.5, 8, 4, 4, R.red).rect(0.5, 7, 8, 2, R.cream[3]).rect(4, 0, 1, 5, R.wood[2]).rect(5, 0.5, 3, 2, R.gold[3]));
  }),
  // ---- Woods
  fern: sprite(
    20,
    12,
    (s) => {
      for (const [tx, ty, at] of [
        [1, 5, 1.5],
        [19, 5, 1.5],
        [4, 1, 2],
        [16, 1, 2],
        [10, 0, 2.5],
      ] as const)
        for (let t = 0; t <= 1; t += 0.05) {
          const [x, y] = [10 + (tx - 10) * t, 11 + (ty - 11) * Math.sin((t * Math.PI) / 2)];
          const w = 1.6 * (1 - t) + 0.4;
          s.rect(Math.round((x - w) * 2) / 2, Math.round(y * 2) / 2, 0.5 + w, 0.5, toneAt(R.leaf, at + (t > 0.7 ? 1 : 0.3))).rect(
            Math.round(x * 2) / 2,
            Math.round((y + 0.5) * 2) / 2,
            w,
            0.5,
            toneAt(R.leaf, at - 0.5),
          );
        }
    },
    false,
  ),
  toadstools: sprite(18, 12, (s) => {
    for (const [x, y, r] of [
      [5, 4, 4],
      [12, 6, 3.2],
      [16, 8, 2],
    ] as const) {
      s.part((p) => p.rect(x - 1, y, 2, 11 - y, R.cream[3]).rect(x, y, 1, 11 - y, R.cream[1]));
      s.part((p) =>
        p
          .ball(x, y + 0.6, r, r, R.red)
          .clear(0, y + 1.5, 18, 12)
          .ball(x - r * 0.4, y - r * 0.4, 0.8, 0.6, flat(WHITE))
          .ball(x + r * 0.4, y - r * 0.2, 0.7, 0.6, flat(R.cream[3])),
      );
    }
  }),
  fallen: sprite(42, 17, (s) => {
    s.part((p) => p.line(28, 6, 33, 0, R.bark[2], 2).line(14, 7, 10, 1, R.bark[1], 1.5));
    s.part((p) =>
      p
        .poly(
          [
            [3, 6],
            [38, 4],
            [41, 13],
            [4, 16],
          ],
          R.bark,
        )
        .shade(R.bark, (x, y) => bark(6)(y * 1.1, x * 0.8)),
    );
    s.part((p) => p.ball(4, 11, 3.6, 5, R.bark).ball(4, 11, 2.6, 3.9, flat(R.wood[3])).ball(4, 11, 1.4, 2.2, flat(R.wood[1])));
    s.detail(() => {
      for (let x = 9; x < 38; x += 0.5)
        if (noise(x, 0, 4, 3) > 0.42)
          s.rect(x, 5.5 - (x - 3) * 0.057 - noise(x, 5, 1.2, 2), 0.5, 1.5, toneAt(R.moss, 2 + noise(x, 9, 1, 1) * 1.5));
      for (const [x, y] of [
        [20, 9],
        [24, 11],
        [27, 8.5],
      ] as const)
        s.ball(x, y, 2, 1, R.copper).rect(x - 2, y, 4, 0.5, R.copper[4]);
    });
  }),
  roots: sprite(30, 12, (s) =>
    s.part((p) =>
      p
        .line(0, 9, 8, 4, R.bark[2], 2)
        .line(8, 4, 15, 6, R.bark[2], 2.5)
        .line(15, 6, 22, 3, R.bark[2], 2)
        .line(22, 3, 29, 8, R.bark[1], 1.5)
        .line(12, 6, 11, 11, R.bark[1], 1.5)
        .line(20, 4, 23, 10, R.bark[1], 1.5)
        .shade(R.bark, bark(2)),
    ),
  ),
  web: sprite(
    22,
    20,
    (s) => {
      s.detail(() => {
        const thread = alpha(WHITE, 0.55);
        for (const a of [0, 0.26, 0.52, 0.78, 1.04, 1.3, 1.57]) s.line(0, 0, Math.cos(a) * 20, Math.sin(a) * 18, thread, 0.5);
        for (const r of [5, 9, 13, 17])
          for (let a = 0; a < 1.57; a += 0.02)
            s.rect(Math.cos(a) * r * (1 - Math.abs(Math.sin(a * 12)) * 0.07), Math.sin(a) * r * 0.9, 0.5, 0.5, thread);
        s.ball(9, 8, 1.2, 1.1, R.night).rect(8, 6.5, 0.5, 0.5, R.night[2]);
      });
    },
    false,
  ),
  birdhouse: sprite(13, 26, (s) => {
    s.part((p) => post(p, 5.5, 10, 2, 16));
    s.part((p) =>
      p.rect(2, 4, 9, 8, R.wood[3]).rect(9, 4, 2, 8, R.wood[2]).shade(R.wood, grain(true, 2)).ball(6.5, 8, 1.8, 1.8, flat(INK)),
    );
    s.part((p) =>
      p.poly(
        [
          [0, 5],
          [6.5, 0],
          [13, 5],
        ],
        R.teal,
      ),
    );
  }),
  deadlantern: sprite(12, 22, (s) => {
    s.part((p) => p.line(2, 21, 4, 4, R.bark[2], 1.5).line(4, 4, 10, 3, R.bark[2], 1.5));
    s.line(9.5, 4, 9.5, 8, R.iron[2], 0.5).part((p) =>
      p.rect(7, 8, 5, 7, R.iron[1]).rect(8, 9, 3, 5, R.leaf[3]).rect(9, 11, 1, 2, R.leaf[4]),
    );
  }),
  // ---- Hills
  kettle: sprite(18, 14, (s) => {
    // Half buried, still warm.
    s.part((p) =>
      p
        .ball(9, 9, 6.6, 6, R.copper)
        .shade(R.copper, dents(4))
        .poly(
          [
            [14, 7],
            [18, 3],
            [18, 5],
            [15, 10],
          ],
          R.copper,
        )
        .rect(6, 2, 6, 1.5, R.copper[1]),
    );
    s.part((p) => p.line(3, 6, 1, 1, R.wood[1], 1).line(1, 1, 10, 0, R.wood[2], 1).ball(9, 2, 1.2, 1, R.gold));
    s.clear(0, 13, 18, 2);
  }),
  vent: sprite(18, 8, (s) => {
    s.part((p) =>
      p.ball(9, 5, 8.5, 3.4, R.bark).shade(R.bark, rock(3)).ball(9, 4, 5.4, 1.9, flat(R.bark[0])).ball(9, 4.4, 4, 1.2, flat(R.copper[2])),
    );
  }),
  cairn: sprite(13, 17, (s) => {
    for (const [x, y, rx, ry] of [
      [6.5, 14, 6.2, 2.8],
      [6, 9.6, 4.8, 2.4],
      [7, 6, 3.6, 2],
      [6.4, 3, 2.4, 1.6],
    ] as const)
      s.part((p) => p.ball(x, y, rx, ry, R.stone).shade(R.stone, rock(x + y)));
  }),
  thistle: sprite(13, 15, (s) => {
    for (const [x, y] of [
      [3, 4],
      [7, 1.5],
      [10.5, 5],
    ] as const) {
      s.line(6.5, 14, x, y + 2, R.moss[2], 0.5).part((p) =>
        p
          .ball(x, y + 2, 1.5, 1.6, R.moss)
          .rect(x - 1, y - 0.5, 2, 1.5, R.violet[3])
          .rect(x - 1.5, y - 0.5, 0.5, 1, R.violet[4]),
      );
    }
    s.detail(() => s.line(5, 11, 1, 8, R.moss[3], 0.5).line(8, 12, 12, 9, R.moss[3], 0.5));
  }),
  oldskull: sprite(16, 11, (s) => {
    s.part((p) =>
      p
        .line(1, 1, 4, 4, R.bone[3], 1.5)
        .line(15, 1, 12, 4, R.bone[2], 1.5)
        .ball(8, 5, 4.4, 3.6, R.bone)
        .poly(
          [
            [5, 6],
            [11, 6],
            [10, 11],
            [6, 11],
          ],
          R.bone,
        ),
    );
    s.rect(5, 4.5, 2, 2, INK).rect(9, 4.5, 2, 2, INK).rect(7, 8.5, 0.5, 1, INK).rect(8.5, 8.5, 0.5, 1, INK);
  }),
  cart: sprite(26, 17, (s) => {
    s.part((p) => p.ball(13, 5, 9, 4, R.stone).ball(9, 4, 2.4, 2, R.blue).ball(16, 3.6, 2.6, 2.2, R.blue).shade(R.stone, rock(2)));
    s.part((p) =>
      p
        .poly(
          [
            [1, 5],
            [25, 5],
            [22, 14],
            [4, 14],
          ],
          R.iron,
        )
        .rect(1, 5, 24, 1.5, R.iron[3])
        .shade(R.iron, dents(8)),
    );
    for (const x of [7, 19]) s.part((p) => p.ball(x, 14, 2.8, 2.8, R.slate).ball(x, 14, 1, 1, flat(R.iron[4])));
  }),
  // ---- The drowned town
  lilies: sprite(26, 11, (s) => {
    for (const [x, y, r] of [
      [5, 4, 4.4],
      [14, 7, 5],
      [21, 3.4, 3.8],
    ] as const) {
      s.part((p) => p.ball(x, y, r, r * 0.5, R.leaf).erase((i, j) => i > x && Math.abs(j - y + 0.5) < (i - x) * 0.28));
      s.detail(() => s.line(x, y, x - r * 0.7, y - 0.5, R.leaf[1], 0.5));
    }
    s.part((p) => p.ball(13, 5, 2, 1.6, R.pink).ball(13, 4.4, 1, 0.9, R.gold));
  }),
  chimney: sprite(16, 15, (s) => {
    s.part((p) =>
      p
        .rect(3, 2, 10, 12, R.red[1])
        .shade(R.red, bricks(4, 2.4, 3))
        .rect(2, 1, 12, 2, R.stone[2]),
    );
    s.detail(() =>
      s.rect(2, 12, 12, 0.5, R.teal[3]).rect(4, 13, 8, 0.5, R.teal[4]).rect(3, 9, 3, 1, R.moss[2]).rect(3, 9, 2, 0.5, R.moss[3]),
    );
  }),
  driftbarrel: sprite(16, 10, (s) => {
    s.part((p) =>
      p.ball(8, 5.5, 7.6, 4.4, R.wood).shade(R.wood, grain(true, 6)).rect(4, 1.5, 1, 7, R.iron[2]).rect(11, 1.5, 1, 7, R.iron[2]),
    );
    s.detail(() => s.rect(1, 8, 14, 0.5, R.teal[4]).rect(3, 9, 11, 0.5, R.teal[3]));
  }),
  mooring: sprite(8, 19, (s) => {
    s.part((p) => post(p, 1.5, 1, 5, 17, R.bark).ball(4, 1.6, 2.6, 1.2, flat(R.bark[3])));
    s.part((p) => p.rect(1, 6, 6, 1, R.cream[2]).rect(1, 7.5, 6, 1, R.cream[2]).line(6, 8, 7.5, 13, R.cream[1], 0.5));
    s.detail(() => s.rect(1.5, 14, 5, 1, R.moss[2]).rect(2, 13.5, 3, 0.5, R.moss[3]));
  }),
  frog: sprite(9, 7, (s) => {
    s.part((p) => p.ball(4.5, 4.6, 4, 2.4, R.leaf).ball(2.6, 2.2, 1.3, 1.3, R.leaf).ball(6.4, 2.2, 1.3, 1.3, R.leaf));
    s.rect(2.5, 1.8, 0.5, 1, INK).rect(6, 1.8, 0.5, 1, INK).rect(3, 4.6, 3, 0.5, R.leaf[0]);
  }),
  arch: sprite(30, 32, (s) => {
    s.part((p) =>
      p
        .rect(2, 8, 7, 24, R.stone[2])
        .rect(21, 14, 7, 18, R.stone[2])
        .poly(
          [
            [2, 9],
            [5, 3],
            [12, 0],
            [19, 1],
            [21, 5],
            [15, 6],
            [9, 10],
          ],
          R.stone[2],
        )
        .shade(R.stone, (x, y) => bricks(5, 4, 6)(x, y) + rock(3)(x, y) * 0.6),
    );
    s.detail(() => {
      for (let y = 6; y < 28; y += 0.5)
        if (noise(3, y, 3, 4) > 0.45) s.rect(2 + noise(y, 1, 2, 5) * 4, y, 1.5, 0.5, toneAt(R.moss, 2 + noise(y, 3, 1, 2)));
    });
  }),
  // ---- Snow
  snowman: sprite(18, 25, (s) => {
    s.part((p) => p.ball(9, 19, 7.4, 6, R.ice))
      .part((p) => p.ball(9, 11, 5.2, 4.8, R.ice))
      .part((p) => p.ball(9, 5.4, 3.8, 3.6, R.ice));
    s.line(4, 11, 0, 7, R.bark[2], 0.5).line(14, 11, 18, 8, R.bark[2], 0.5).line(1, 8, 0, 9.5, R.bark[2], 0.5);
    s.part((p) => p.rect(5, 1.5, 8, 1, R.night[2]).rect(6.5, -1, 5, 3, R.night[2]));
    s.rect(7, 4.6, 1, 1, INK)
      .rect(10, 4.6, 1, 1, INK)
      .line(9, 6.3, 12, 7, R.copper[2], 0.5)
      .rect(8.8, 10, 0.7, 0.7, INK)
      .rect(8.8, 12.5, 0.7, 0.7, INK);
    s.part((p) => p.rect(5.5, 7.6, 7, 1.5, R.red[2]).rect(11, 8.5, 1.5, 4, R.red[1]));
  }),
  sled: sprite(26, 11, (s) => {
    s.part((p) =>
      p.line(2, 9, 22, 9, R.iron[2], 1).line(22, 9, 25, 5, R.iron[3], 1).line(6, 5, 6, 9, R.wood[1], 1).line(18, 5, 18, 9, R.wood[1], 1),
    );
    s.part((p) => p.rect(1, 3, 21, 2.5, R.red[2]).rect(1, 3, 21, 0.5, R.red[4]).shade(R.red, grain(true, 4)));
    s.part((p) => p.ball(8, 2, 4, 2, R.cream));
  }),
  frozenbell: sprite(20, 17, (s) => {
    s.part((p) =>
      p
        .poly(
          [
            [6, 1],
            [13, 2],
            [16, 9],
            [19, 14],
            [1, 14],
            [3, 8],
          ],
          R.gold,
        )
        .shade(R.gold, dents(3))
        .rect(1, 13, 18, 2, R.gold[1]),
    );
    s.part((p) => p.ball(8, 2.4, 5.4, 2, flat(R.ice[4])));
    s.detail(() => {
      for (const [x, h] of [
        [2, 3],
        [5, 4],
        [9, 2.5],
        [13, 4],
        [17, 3],
      ] as const)
        s.poly(
          [
            [x, 14],
            [x + 1.5, 14],
            [x + 0.7, 14 + h],
          ],
          R.ice[3],
        );
      s.line(12, 4, 11, 8, R.gold[0], 0.5).line(11, 8, 13, 11, R.gold[0], 0.5);
    });
  }),
  twigs: sprite(15, 14, (s) => {
    s.part((p) =>
      p
        .line(7, 13, 6, 4, R.bark[2], 1)
        .line(6, 7, 1, 2, R.bark[2], 0.5)
        .line(7, 9, 13, 3, R.bark[1], 0.5)
        .line(3, 4, 3, 0, R.bark[2], 0.5)
        .line(10, 6, 14, 6, R.bark[1], 0.5),
    );
    s.detail(() =>
      s
        .line(1, 1.5, 3, 3.5, R.ice[4], 0.5)
        .line(10.5, 5, 13, 2.5, R.ice[4], 0.5)
        .rect(5.5, 3.5, 1, 0.5, R.ice[4])
        .ball(3.2, 0.8, 0.8, 0.8, R.red)
        .ball(13.6, 6.6, 0.8, 0.8, R.red),
    );
  }),
  // ---- Below ground
  candles: sprite(16, 13, (s) => {
    for (const [x, y] of [
      [2, 5],
      [7, 2],
      [12, 6],
    ] as const)
      s.part((p) =>
        p
          .rect(x, y + 3, 3, 10 - y, R.cream[3])
          .rect(x + 2, y + 3, 1, 10 - y, R.cream[1])
          .ball(x + 1.5, 12, 2.6, 1, R.cream),
      ).ball(x + 1.5, y + 1, 0.9, 1.7, [INK, R.copper[3], R.gold[3], R.gold[4], WHITE]);
  }),
  bones: sprite(18, 8, (s) => {
    s.part((p) => p.line(1, 6, 10, 2, R.bone[3], 1).ball(1.4, 6, 1.2, 1.2, R.bone).ball(11, 2.4, 1.2, 1.2, R.bone));
    s.part((p) => p.line(8, 6.5, 17, 5.5, R.bone[2], 1).ball(8, 6.8, 1.1, 1, R.bone).ball(17, 5.8, 1.1, 1, R.bone));
  }),
  rubble: sprite(22, 9, (s) => {
    for (const [x, y, r] of [
      [4, 6, 3],
      [10, 5, 4],
      [16, 6.4, 2.8],
      [20, 7.4, 1.4],
      [7, 7.6, 1.6],
    ] as const)
      s.part((p) =>
        p
          .poly(
            [
              [x - r, y + r * 0.6],
              [x - r * 0.6, y - r * 0.6],
              [x + r * 0.3, y - r * 0.9],
              [x + r, y],
              [x + r * 0.7, y + r * 0.7],
            ],
            R.stone,
          )
          .shade(R.stone, rock(x)),
      );
  }),
  broken: sprite(16, 9, (s) => {
    s.part((p) => p.ball(6, 6, 5, 3.4, R.copper).erase((x, y) => y < 5 - Math.sin(x * 1.8) * 1.4));
    s.part((p) =>
      p.poly(
        [
          [11, 8],
          [13, 4],
          [15.5, 7.6],
        ],
        R.copper,
      ),
    ).part((p) =>
      p.poly(
        [
          [8.6, 9],
          [10, 6.6],
          [11.6, 9],
        ],
        R.copper,
      ),
    );
  }),
  chain: sprite(6, 30, (s) => {
    s.detail(() => {
      for (let y = 0; y < 26; y += 3)
        s.rect(2, y, 1.5, 2, R.iron[2])
          .rect(2, y, 0.5, 2, R.iron[4])
          .rect(2.5, y + 2, 0.5, 1, R.iron[1]);
    });
    s.part((p) => p.ball(3, 27, 2.6, 2.4, R.iron).ball(3, 27, 1.2, 1.1, flat(INK)));
  }),
  banner: sprite(14, 24, (s) => {
    s.part((p) => p.rect(0, 0, 14, 1.5, R.wood[2]));
    s.part((p) =>
      p
        .poly(
          [
            [1.5, 1.5],
            [12.5, 1.5],
            [12.5, 19],
            [9.5, 17],
            [7, 22],
            [4.5, 17],
            [1.5, 20],
          ],
          R.violet,
        )
        .shade(R.violet, folds(7, -14, 20, 2)),
    );
    s.part((p) =>
      p
        .poly(
          [
            [5, 6],
            [9, 6],
            [10, 11],
            [4, 11],
          ],
          R.gold,
        )
        .rect(6.5, 11, 1, 1.5, R.gold[1]),
    );
  }),
  straw: sprite(
    24,
    8,
    (s) => {
      s.detail(() => {
        for (let i = 0; i < 46; i++) {
          const [x, y, a] = [2 + ((i * 7.3) % 19), 1 + ((i * 3.7) % 5.5), (i * 2.4) % 3.1];
          s.line(x, y, x + Math.cos(a) * 3, y + Math.sin(a) * 1.2, toneAt(R.gold, 1.5 + (i % 4) * 0.5), 0.5);
        }
      });
    },
    false,
  ),
  toolrack: sprite(30, 17, (s) => {
    s.part((p) => p.rect(0, 1, 30, 3, R.wood[2]).rect(0, 1, 30, 0.5, R.wood[4]).shade(R.wood, grain(true, 4)));
    s.part((p) => p.rect(3, 3, 1.5, 10, R.wood[3]).rect(1, 10, 5.5, 3.5, R.iron[2]).rect(1, 10, 5.5, 0.5, R.iron[4]));
    s.part((p) => p.line(11, 3, 9, 13, R.iron[3], 1).line(11, 3, 13, 13, R.iron[2], 1).ball(11, 4, 1.2, 1.2, R.iron));
    s.part((p) =>
      p.rect(18, 3, 1.5, 8, R.wood[3]).poly(
        [
          [16, 10],
          [21.5, 10],
          [20.5, 15],
          [17, 15],
        ],
        R.iron,
      ),
    );
    s.part((p) => p.ball(26, 9, 2.8, 3.8, R.iron).ball(26, 9, 1.6, 2.6, flat(R.wood[0])).rect(25.5, 3, 1, 3, R.iron[2]));
  }),
  papers: sprite(18, 9, (s) => {
    s.part((p) =>
      p.poly(
        [
          [1, 3],
          [8, 1],
          [10, 6],
          [3, 8],
        ],
        R.cream[3],
      ),
    ).part((p) =>
      p.poly(
        [
          [9, 3],
          [17, 4],
          [16, 9],
          [8, 8],
        ],
        R.cream[3],
      ),
    );
    s.detail(() =>
      s
        .line(3, 4, 7, 3, R.wood[2], 0.5)
        .line(4, 5.5, 8, 4.5, R.wood[2], 0.5)
        .line(10.5, 5, 15, 5.5, R.wood[2], 0.5)
        .line(10, 6.5, 14, 7, R.red[2], 0.5),
    );
  }),
  broom: sprite(9, 24, (s) => {
    s.part((p) => p.line(7, 0, 4, 16, R.wood[3], 1)).part((p) =>
      p
        .poly(
          [
            [2, 15],
            [6, 16],
            [7, 23.5],
            [0, 23],
          ],
          R.gold,
        )
        .shade(R.gold, fur(3, 0))
        .rect(2, 15.5, 4, 1, R.red[2]),
    );
  }),
  cushion: sprite(18, 9, (s) =>
    s.part((p) =>
      p
        .ball(9, 5, 8.6, 3.8, R.wood)
        .ball(9, 4.4, 7, 2.8, R.red)
        .shade(R.red, (x, y) => (Math.sin(x * 1.7 + y) > 0.7 ? 0.6 : 0)),
    ),
  ),
  crystals: sprite(18, 17, (s) => {
    for (const [x, top, w, lean] of [
      [4, 6, 2.4, -2],
      [9, 0, 3, 0.5],
      [14, 7, 2.2, 2.4],
    ] as const)
      s.part((p) =>
        p
          .poly(
            [
              [x - w, 15],
              [x - w * 0.8 + lean, top + 3],
              [x + lean, top],
              [x + w * 0.8 + lean, top + 4],
              [x + w, 15],
            ],
            R.blue,
          )
          .line(x + lean * 0.5, top + 3, x, 14, R.blue[4], 0.5),
      );
    s.part((p) => p.ball(9, 15, 8, 2, R.stone).shade(R.stone, rock(2)));
  }),
  rope: sprite(8, 40, (s) => {
    s.part((p) => {
      for (let y = 0; y < 34; y += 0.5) p.rect(3 + (y % 2 < 1 ? 0 : 0.5), y, 1.5, 0.5, toneAt(R.cream, y % 2 < 1 ? 2 : 1));
      p.ball(4, 35, 2.4, 2, R.red).poly(
        [
          [2, 35],
          [6, 35],
          [6.6, 39.5],
          [1.4, 39.5],
        ],
        R.red,
      );
    });
  }),
};
/** Things that lie flat: no shadow to speak of, and anyone may walk over them. */
export const FLAT = new Set([
  'blanket',
  'lilies',
  'straw',
  'papers',
  'apples',
  'bones',
  'web',
  'vent',
  'roots',
  'plotpegs',
  'driftbarrel',
  'boat',
  'buoy',
  'chimney',
  'broken',
  'fern',
]);
/** Things that hang on the back wall. */
export const HUNG = new Set(['web', 'chain', 'banner', 'toolrack', 'rope']);
/** Things that lie in the water. */
export const AFLOAT = new Set(['lilies', 'boat', 'driftbarrel', 'buoy', 'chimney', 'mooring']);
