import { INK, mix, placeOf, R, type Ramp, toneAt, WHITE } from '../palette.ts';
import { type Surface, sprite } from '../surface.ts';
import { dents, folds, fur, rock, scales } from '../texture.ts';
import { embers, eyes } from './faces.ts';

const flat = (c: number): Ramp => [c, c, c, c, c];

export const bosses: Record<string, Surface> = {
  /** King Rutabaga: a turnip who found a crown. */
  rutabaga: sprite(56, 60, (s) => {
    s.part((p) => {
      for (const [x, y, w] of [
        [12, 9, 3],
        [20, 3, 3],
        [36, 3, 3],
        [43, 9, 3],
      ] as const) {
        p.line(28, 18, x, y, R.leaf[2], w);
        p.ball(x, y, 6, 4.5, R.leaf).line(x - 3, y, x + 3, y, R.leaf[3]);
        p.detail(() =>
          p
            .line(x - 4, y + 0.5, x + 4, y + 0.5, R.leaf[1], 0.5)
            .line(x - 1, y - 3, x - 2, y, R.leaf[1], 0.5)
            .line(x + 2, y - 3, x + 1, y, R.leaf[1], 0.5)
            .line(x, y + 3, x + 1, y + 0.5, R.leaf[1], 0.5),
        );
      }
    });
    s.part((p) =>
      p
        .line(12, 50, 6, 55, R.cream[1], 3)
        .line(42, 50, 48, 55, R.cream[1], 3)
        .poly(
          [
            [20, 48],
            [36, 48],
            [29, 60],
          ],
          R.cream[2],
        ),
    );
    s.part((p) => {
      p.ball(28, 35, 22, 18, R.cream);
      p.fill((x, y) => (y + Math.sin(x / 3) * 1.5 < 31 && p.get(x, y) ? mix(p.get(x, y), R.violet[2], 0.66) : undefined));
      p.line(9, 41, 15, 42, R.cream[1]).line(40, 45, 46, 43, R.cream[1]).line(20, 50, 26, 51, R.cream[1]);
      p.shade(R.cream, (x, y) => (Math.sin(y * 1.1 + Math.sin(x * 0.22) * 1.6) < -0.86 ? -0.6 : 0)).detail(() => {
        // Rootlets, and dirt nobody dares to mention.
        for (const [x, y, dx] of [
          [12, 46, 3],
          [36, 51, 4],
          [30, 49.5, 3],
          [44, 39, 3],
          [8.5, 37, 2.5],
        ] as const)
          p.line(x, y, x + dx, y + 0.5, R.cream[1], 0.5).line(x, y + 0.5, x + dx, y + 1, R.cream[4], 0.5);
        p.ball(19, 24, 3, 1.6, [R.cream[2], R.cream[3], R.cream[3], R.cream[4], WHITE]);
      });
    });
    s.part((p) => {
      p.poly(
        [
          [17, 21],
          [15, 9],
          [22, 15],
          [28, 7],
          [34, 15],
          [41, 9],
          [39, 21],
        ],
        R.gold,
      )
        .rect(17, 19, 22, 3, R.gold[1])
        .rect(17, 19, 22, 1, R.gold[3]);
      p.rect(27, 14, 2, 3, R.red[3]).rect(20, 16, 2, 2, R.blue[3]).rect(34, 16, 2, 2, R.blue[3]);
      p.detail(() => {
        p.rect(27, 14, 1, 1, R.red[4]).rect(28.5, 15, 0.5, 2, R.red[1]).rect(20, 16, 1, 0.5, R.blue[4]).rect(34, 16, 1, 0.5, R.blue[4]);
        for (let x = 18; x < 39; x += 2) p.rect(x, 20.5, 1, 0.5, R.gold[4]);
        for (const [x, y] of [
          [15, 8.5],
          [28, 6.5],
          [41, 8.5],
        ] as const)
          p.ball(x, y, 1.4, 1.4, R.gold);
      });
    });
    eyes(s, 17, 31, 18, 6, 4);
    s.line(15, 28, 21, 30, INK, 2).line(40, 28, 34, 30, INK, 2);
    s.poly(
      [
        [19, 41],
        [37, 41],
        [34, 47],
        [22, 47],
      ],
      INK,
    )
      .rect(21, 41, 3, 2, WHITE)
      .rect(32, 41, 3, 2, WHITE)
      .rect(25, 45, 6, 2, R.red[2])
      .detail((q) =>
        q
          .rect(25, 45, 6, 0.5, R.red[3])
          .rect(28, 45.5, 0.5, 1.5, R.red[1])
          .rect(23.5, 41, 0.5, 2, R.cream[2])
          .rect(34.5, 41, 0.5, 2, R.cream[2]),
      );
  }),
  /** Nan Longlegs: she knits. */
  longlegs: sprite(76, 56, (s) => {
    s.part((p) => {
      for (const [ax, ay, bx, by] of [
        [14, 8, 4, 40],
        [8, 18, 1, 50],
        [18, 22, 11, 54],
        [22, 30, 20, 55],
      ] as const)
        p.line(30, 28, ax, ay, R.night[3], 2)
          .line(ax, ay, bx, by, R.night[2], 2)
          .rect(ax - 1, ay - 1, 4, 3, R.violet[3]);
      p.shade(R.night, (x, y) => (Math.sin(y * 1.6 + x * 0.3) < -0.8 ? -0.7 : 0));
      p.mirror();
    });
    s.part((p) => {
      p.ball(38, 19, 17, 16, R.violet).shade(R.violet, fur(4, 0.2));
      for (const [x, y] of [
        [30, 10],
        [38, 7],
        [46, 10],
        [34, 16],
        [42, 16],
      ] as const)
        p.poly(
          [
            [x - 2.5, y],
            [x, y - 3],
            [x + 2.5, y],
            [x, y + 3],
          ],
          R.pink[3],
        );
      p.shade(R.pink, (x, y) => ((x + y) % 2 < 0.8 ? 0 : 0.5));
    });
    s.part((p) => p.ball(38, 37, 12, 11, R.night).shade(R.night, fur(8, 0)));
    // Hair in a bun, with the pins still in it.
    s.part((p) =>
      p
        .ball(38, 28, 11.5, 5, R.stone)
        .ball(38, 23, 5, 4, R.stone)
        .shade(R.stone, (x, y) => Math.sin((y < 25 ? Math.atan2(y - 23, x - 38) * 5 : (x - 38) * 0.9) + y * 0.8) * 0.6)
        .detail((q) => q.line(33, 20, 43, 25, R.gold[3], 0.5).rect(32.5, 19.5, 1, 1, R.red[3])),
    );
    s.part((p) => p.ball(32.5, 37, 5, 5, flat(R.gold[3])).ball(43.5, 37, 5, 5, flat(R.gold[3])));
    s.ball(32.5, 37, 3.6, 3.6, flat(R.cream[4])).ball(43.5, 37, 3.6, 3.6, flat(R.cream[4])).rect(37, 36, 2, 1, R.gold[1]);
    eyes(s, 32, 35, 11, 4);
    s.rect(33, 44, 2, 3, WHITE).rect(41, 44, 2, 3, WHITE).rect(28, 32, 2, 2, R.red[3]).rect(46, 32, 2, 2, R.red[3]);
    s.part((p) =>
      p
        .ball(57, 45, 5, 5, R.red)
        .shade(R.red, (x, y) =>
          Math.sin((x - 57) * 1.4 + (y - 45) * 2.6) > 0.55 ? 0.8 : Math.sin((x - 57) * 1.4 + (y - 45) * 2.6) < -0.7 ? -0.8 : 0,
        ),
    );
    s.line(50, 50, 63, 38, R.iron[4]).line(52, 38, 63, 50, R.iron[3]);
  }),
  /** The Boilerback: an old tortoise with a stove for a shell. */
  boilerback: sprite(76, 56, (s) => {
    s.part((p) =>
      p
        .ball(18, 48, 7, 6, R.moss)
        .ball(56, 48, 7, 6, R.moss)
        .shade(R.moss, scales(2.6, 0.5))
        .detail((q) => {
          for (const x of [14, 17, 20, 52, 55, 58]) q.ball(x + 0.5, 53, 1, 0.9, R.bone);
        })
        .poly(
          [
            [62, 40],
            [74, 44],
            [62, 46],
          ],
          R.moss,
        ),
    );
    s.part((p) =>
      p.rect(41, 2, 9, 14, R.iron[1]).rect(42, 2, 3, 14, R.iron[2]).rect(39, 1, 13, 4, R.iron[2]).rect(39, 1, 13, 1, R.iron[3]),
    );
    s.part((p) => {
      p.ball(38, 33, 27, 22, R.copper);
      p.clear(0, 44, 76, 12);
      p.fill((x, y) => {
        const c = p.get(x, y);
        if (!c) return undefined;
        // Seams between the plates, each with a lit lip on its far side.
        const seams = [x - 38 - (y - 33) * 0.35, x - 24 - (33 - y) * 0.5, x - 53 + (33 - y) * 0.45, y - 24];
        if (seams.some((d) => Math.abs(d) < 0.6)) return R.copper[1];
        return seams.some((d) => d >= 0.6 && d < 1.2) ? R.copper[3] : undefined;
      });
      p.shade(R.copper, dents(5));
      for (const x of [19, 30, 44, 56]) p.rect(x, 27, 2, 2, R.copper[4]).rect(x, 28, 2, 1, R.copper[3]);
      p.detail(() => {
        for (const x of [14, 22, 32, 47, 55, 61]) p.ball(x, 39, 0.9, 0.9, R.copper).rect(x - 0.5, 38.5, 0.5, 0.5, R.copper[4]);
      });
      p.rect(11, 41, 54, 4, R.iron[2]).rect(11, 41, 54, 1, R.iron[3]).rect(11, 44, 54, 1, R.iron[1]);
    });
    s.part((p) => p.ball(41, 34, 8, 7, R.iron));
    s.ball(41, 34, 5.6, 4.8, flat(R.red[1])).ball(41, 35.5, 4.5, 3.4, flat(R.copper[3])).ball(41, 36.5, 2.6, 2, flat(R.gold[4]));
    for (const x of [38, 41, 44]) s.line(x, 29, x, 39, R.iron[1]);
    s.part((p) =>
      p
        .ball(10, 38, 9.5, 8.5, R.moss)
        .ball(4, 41, 4, 4, R.moss)
        .shade(R.moss, (x, y) => (x > 11 || y < 33 ? scales(2.4, 0.5)(x, y) : 0)),
    );
    s.detail(() => s.line(8, 39.5, 12, 39.5, R.moss[1], 0.5).line(8.5, 40.5, 11.5, 40.5, R.moss[1], 0.5));
    s.rect(9, 34, 3, 4, INK).set(9, 34, WHITE).line(7, 32, 13, 33, R.moss[0], 1).line(1, 43, 9, 44, R.moss[0]).set(2, 39, R.moss[0]);
    s.rect(12, 43, 3, 2, R.moss[3]);
  }),
  /** Old Lampjaw: the light at the end of the flooded corridor. */
  lampjaw: sprite(72, 60, (s) => {
    s.part((p) =>
      p
        .poly(
          [
            [56, 34],
            [71, 20],
            [68, 36],
            [71, 52],
          ],
          R.teal,
        )
        .poly(
          [
            [28, 18],
            [44, 6],
            [50, 24],
          ],
          R.teal,
        ),
    );
    s.part((p) => {
      p.ball(34, 36, 27, 21, R.teal);
      // Scales, in rows that overlap towards the tail.
      p.fill((x, y) => {
        if (!p.get(x, y) || x < 36 || y > 50) return undefined;
        const row = Math.floor(y / 4);
        const [u, v] = [(((x + (row % 2) * 2.5) % 5) + 5) % 5, y - row * 4];
        const rim = Math.hypot(u - 2.5, v) - 2.7;
        return Math.abs(rim) < 0.45 ? toneAt(R.teal, placeOf(p.get(x, y))[1] - 0.5) : undefined;
      });
    });
    s.part((p) => p.ball(48, 42, 7, 4, R.teal).shade(R.teal, (x, y) => (Math.sin(Math.atan2(y - 42, x - 40) * 22) < -0.5 ? -0.8 : 0)));
    s.detail(() => {
      for (const y of [24, 28, 32, 36, 40, 44, 48]) s.line(60, 35.5 + (y - 36) * 0.3, 68.5, y, R.teal[1], 0.5);
      for (const [x, y] of [
        [36, 13.5],
        [40, 10],
        [44, 8.5],
      ] as const)
        s.line(x, y, x + 4, 20, R.teal[1], 0.5);
    });
    s.poly(
      [
        [8, 38],
        [22, 33],
        [40, 38],
        [38, 50],
        [24, 54],
        [12, 49],
      ],
      R.red[0],
    ).poly(
      [
        [14, 47],
        [30, 46],
        [34, 51],
        [22, 53],
      ],
      R.red[2],
    );
    for (const [x, y, t] of [
      [10, 38, 5],
      [15, 36, 7],
      [21, 34, 6],
      [27, 35, 8],
      [33, 36, 5],
    ] as const)
      s.poly(
        [
          [x, y],
          [x + 4, y],
          [x + 2, y + t],
        ],
        WHITE,
      );
    for (const [x, y, t] of [
      [13, 50, 5],
      [19, 53, 7],
      [26, 54, 6],
      [32, 52, 5],
    ] as const)
      s.poly(
        [
          [x, y],
          [x + 4, y],
          [x + 2, y - t],
        ],
        R.cream[3],
      );
    s.part((p) => p.ball(26, 25, 6, 6, R.cream));
    s.detail(() => s.line(28, 27, 31, 28, R.red[2], 0.5).line(29, 24, 31.5, 23.5, R.red[2], 0.5).line(27, 29, 28.5, 30.5, R.red[2], 0.5));
    s.rect(23, 24, 4, 5, INK)
      .rect(23, 24, 2, 2, WHITE)
      .poly(
        [
          [18, 18],
          [33, 22],
          [33, 24],
          [19, 21],
        ],
        R.teal[0],
      );
    s.part((p) => p.line(30, 16, 24, 5, R.teal[2], 2).line(24, 5, 12, 3, R.teal[2], 2).line(12, 3, 7, 8, R.teal[2], 2));
    s.part((p) => p.ball(7, 13, 5.5, 5.5, R.gold).ball(6, 12, 3, 3, flat(R.gold[4])));
  }),
  /** The Hush: what took the voices out of the bells. */
  hush: sprite(68, 68, (s) => {
    s.part((p) => {
      p.line(27, 17, 16, 9, R.bone[2], 2)
        .line(16, 9, 9, 10, R.bone[2], 2)
        .line(16, 9, 14, 1, R.bone[2], 2)
        .line(21, 12, 22, 3, R.bone[2], 2)
        .line(9, 10, 5, 4, R.bone[3], 1);
      p.mirror();
    });
    s.part((p) => {
      p.poly(
        [
          [34, 12],
          [56, 24],
          [64, 48],
          [66, 67],
          [58, 61],
          [52, 67],
          [44, 61],
          [34, 67],
          [24, 61],
          [16, 67],
          [10, 61],
          [2, 67],
          [4, 48],
          [12, 24],
        ],
        R.night[1],
      );
      p.ball(34, 30, 24, 20, [...R.night] as unknown as Ramp);
      p.shade(R.night, folds(34, -6, 13, 2));
      for (const x of [12, 20, 28]) p.line(x, 40, x - 5, 62, R.night[3]).line(67 - x, 40, 72 - x, 62, R.night[0]);
      for (const [x, y] of [
        [14, 36],
        [22, 46],
        [50, 40],
        [45, 52],
        [56, 52],
        [30, 56],
      ] as const)
        p.set(x, y, R.ice[3]).detail(() =>
          p
            .rect(x - 0.5, y + 0.25, 2, 0.5, R.ice[1])
            .rect(x + 0.25, y - 0.5, 0.5, 2, R.ice[1])
            .rect(x, y, 1, 1, WHITE),
        );
    });
    s.part((p) => {
      p.ball(34, 27, 11, 14, R.bone).poly(
        [
          [29, 38],
          [39, 38],
          [34, 46],
        ],
        R.bone[2],
      );
      p.shade(R.bone, rock(3));
    });
    s.ball(29.5, 27, 3, 4.5, flat(INK)).ball(38.5, 27, 3, 4.5, flat(INK));
    embers(s, 29, 27, 9, R.ice[2], 2, 1);
    s.rect(34, 17, 1, 5, R.bone[1]).rect(33, 34, 3, 1, R.bone[1]).line(34, 38, 34, 43, R.bone[1]);
    s.detail(() =>
      s
        .line(38, 16, 40, 20, R.bone[1], 0.5)
        .line(40, 20, 39, 21.5, R.bone[1], 0.5)
        .line(26, 34, 28, 37, R.bone[1], 0.5)
        .line(42, 34, 40, 37, R.bone[1], 0.5),
    );
    s.part((p) => {
      p.ball(12, 47, 4, 3.4, R.bone).ball(56, 47, 4, 3.4, R.bone);
      for (const x of [8, 11, 14]) p.rect(x, 49, 1, 4, R.bone[2]).rect(67 - x, 49, 1, 4, R.bone[2]);
    });
  }),
};

export const pets: Record<string, Surface> = {
  /** Small ones that decide to come along. */
  'pet-sprout': sprite(14, 16, (s) => {
    s.part((p) =>
      p.line(7, 6, 4, 2, R.leaf[2]).line(7, 6, 10, 2, R.leaf[2]).ball(3.5, 2.5, 2.4, 1.6, R.leaf).ball(10.5, 2.5, 2.4, 1.6, R.leaf),
    );
    s.ball(7, 10.5, 5, 4.5, R.cream).fill((x, y) =>
      y > 5 && y < 9 && s.get(x, y) && x > 1 && x < 13 ? mix(s.get(x, y), R.violet[2], 0.6) : undefined,
    );
    eyes(s, 4, 9, 4, 2, 1);
  }),
  'pet-spinner': sprite(16, 12, (s) => {
    s.line(4, 7, 1, 3, R.night[3])
      .line(1, 3, 0, 10, R.night[3])
      .line(11, 7, 14, 3, R.night[3])
      .line(14, 3, 15, 10, R.night[3])
      .line(5, 9, 3, 11, R.night[3])
      .line(10, 9, 12, 11, R.night[3]);
    s.ball(8, 7, 4.5, 4.5, R.violet).shade(R.violet, fur(2, 0));
    eyes(s, 5, 6, 4, 2, 1);
  }),
  'pet-kettle': sprite(16, 13, (s) => {
    s.part((p) =>
      p
        .ball(9, 7, 5.5, 5, R.copper)
        .detail((q) => q.line(9, 2, 9, 9, R.copper[1], 0.5).line(4, 6, 14, 6, R.copper[1], 0.5))
        .rect(8, 0, 3, 2, R.iron[2])
        .rect(4, 9, 11, 1, R.iron[2]),
    );
    s.ball(3, 8, 2.6, 2.4, R.moss).set(2, 7, INK).rect(5, 11, 2, 2, R.moss[2]).rect(11, 11, 2, 2, R.moss[2]);
  }),
  'pet-lantern': sprite(16, 14, (s) => {
    s.part((p) =>
      p.ball(8, 9, 5, 4, R.teal).poly(
        [
          [12, 9],
          [15, 5],
          [15, 13],
        ],
        R.teal,
      ),
    );
    s.line(7, 5, 4, 1, R.teal[2]).rect(2, 1, 2, 2, R.gold[4]).rect(4, 11, 4, 1, WHITE);
    s.rect(6, 7, 1, 2, INK);
  }),
  'pet-owlet': sprite(14, 15, (s) => {
    s.part((p) =>
      p
        .ball(7, 8, 5.5, 6, R.night)
        .poly(
          [
            [2, 5],
            [2, 0],
            [6, 3],
          ],
          R.night[3],
        )
        .poly(
          [
            [12, 5],
            [12, 0],
            [8, 3],
          ],
          R.night[3],
        ),
    );
    s.ball(4.7, 6.5, 2, 2, flat(R.ice[3]))
      .ball(9.3, 6.5, 2, 2, flat(R.ice[3]))
      .rect(4, 6, 1, 1, INK)
      .rect(9, 6, 1, 1, INK)
      .rect(6, 8, 2, 1, R.gold[3]);
    s.rect(5, 11, 1, 1, R.night[3]).rect(8, 11, 1, 1, R.night[3]);
  }),
  'pet-beaver': sprite(18, 15, (s) => {
    s.part((p) =>
      p
        .ball(3, 11, 3.2, 2, R.hair)
        .shade(R.hair, (x, y) => (Math.abs(((x + y) % 2) - 1) < 0.3 || Math.abs(((x - y + 20) % 2) - 1) < 0.3 ? -0.8 : 0)),
    );
    s.part((p) => p.ball(10, 8.5, 5.5, 6, R.wood).ball(6, 3.5, 1.6, 1.6, R.wood).ball(14, 3.5, 1.6, 1.6, R.wood).shade(R.wood, fur(3, 0)));
    s.ball(10, 9.5, 3.2, 2.6, R.wood.map((_, i) => R.cream[Math.max(1, i - 1)]) as unknown as Ramp);
    s.rect(7, 6, 1, 2, INK)
      .rect(12, 6, 1, 2, INK)
      .rect(9, 8, 2, 1, INK)
      .rect(9, 10, 2, 2, WHITE)
      .rect(6, 14, 2, 1, R.wood[1])
      .rect(12, 14, 2, 1, R.wood[1]);
  }),
  'pet-pebble': sprite(14, 12, (s) => {
    s.poly(
      [
        [2, 5],
        [5, 1],
        [10, 1],
        [13, 6],
        [11, 11],
        [3, 11],
      ],
      R.stone,
    ).shade(R.stone, rock(2));
    s.rect(4, 5, 6, 3, R.stone[0]);
    embers(s, 5, 6, 3, R.gold[3], 1, 1);
  }),
  'pet-heron': sprite(14, 18, (s) => {
    s.part((p) => p.ball(6, 10, 4.5, 3, R.iron).shade(R.iron, scales(2, 0.6)).rect(8, 3, 2, 6, R.iron[3]).ball(9, 3, 2.2, 1.8, R.iron));
    s.rect(11, 3, 3, 1, R.copper[3]).set(9, 2, INK).line(6, 1, 8, 2, INK).rect(5, 13, 1, 4, R.copper[2]).rect(7, 13, 1, 4, R.copper[2]);
  }),
};
