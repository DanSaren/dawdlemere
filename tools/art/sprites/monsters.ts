import { INK, mix, R, WHITE } from '../palette.ts';
import { type Surface, sprite } from '../surface.ts';
import { bark, dents, folds, fur, rock, scales } from '../texture.ts';
import { embers, eyes } from './faces.ts';

export const monsters: Record<string, Surface> = {
  // ---- The Buttermeads
  puddling: sprite(24, 20, (s) => {
    s.ball(12, 13, 9.5, 6, R.teal).ball(12, 9, 7, 7, R.teal);
    s.ball(8.5, 5.5, 2, 1.6, [WHITE, WHITE, WHITE, WHITE, WHITE]);
    s.rect(6, 16, 3, 1, R.teal[3]).rect(15, 15, 2, 1, R.teal[1]);
    // Light goes through jelly and gathers at the bottom; bubbles hang where they were swallowed.
    s.shade(R.teal, (x, y) => (Math.hypot((x - 14) / 7, (y - 15.5) / 2.6) < 1 ? 1 : 0)).detail(() => {
      for (const [x, y, r] of [
        [16.5, 7.5, 1.1],
        [18.5, 12, 0.8],
        [6, 12.5, 0.9],
      ] as const)
        s.ball(x, y, r, r, [R.teal[1], R.teal[2], R.teal[3], R.teal[4], WHITE]);
      s.rect(9.5, 6.5, 1, 0.5, R.teal[4]).rect(7, 7.5, 0.5, 1, R.teal[4]);
    });
    eyes(s, 8, 9, 6);
    s.rect(11, 13, 3, 1, R.teal[0]);
  }),
  thornhog: sprite(26, 20, (s) => {
    s.part((p) => {
      p.ball(11, 11, 8.5, 7, R.wood);
      for (const [x, y, a, b] of [
        [3, 12, 0, 12],
        [4, 8, 1, 6],
        [7, 5, 5, 1],
        [11, 4, 11, 0],
        [15, 5, 17, 1],
        [18, 8, 21, 5],
      ] as const)
        p.poly(
          [
            [x - 1.6, y + 1.5],
            [a + 0.5, b + 0.5],
            [x + 2.4, y - 0.5],
          ],
          R.wood[3],
        );
      for (const [x, y] of [
        [7, 9],
        [11, 7],
        [14, 10],
        [9, 12],
        [5, 13],
      ] as const)
        p.line(x, y, x + 1, y + 2, R.wood[4]);
      p.shade(R.wood, fur(3, -0.7)).detail(() => {
        for (const [x, y] of [
          [5, 10],
          [9, 6],
          [13, 8],
          [16, 8],
          [11, 13],
          [8, 15],
          [4, 14.5],
        ] as const)
          p.line(x, y, x - 1.5, y - 2, R.wood[4], 0.5).line(x + 0.5, y, x - 1, y - 2, R.wood[1], 0.5);
      });
    });
    s.part((p) => p.ball(18, 13, 5, 4, R.cream).shade(R.cream, fur(5, 0.3)).ball(18, 15, 1.4, 0.8, R.pink).rect(22, 12, 2, 2, INK));
    s.detail(() => s.rect(22.5, 12, 0.5, 0.5, R.iron[3]));
    eyes(s, 17, 11, 9, 2);
    s.rect(8, 17, 3, 2, R.wood[1]).rect(16, 17, 3, 2, R.wood[1]);
  }),
  gadabout: sprite(22, 24, (s) => {
    // A turnip that has pulled itself out and left.
    s.part((p) => {
      p.line(10, 8, 6, 2, R.leaf[2], 2).line(11, 8, 11, 1, R.leaf[3], 2).line(11, 8, 16, 3, R.leaf[2], 2);
      p.ball(5.5, 2.5, 2.6, 2, R.leaf).ball(17, 3.5, 2.6, 2, R.leaf).ball(11.7, 1.8, 2, 1.8, R.leaf);
      p.detail(() => p.line(4, 3, 7, 3, R.leaf[1], 0.5).line(15.5, 4, 18.5, 4, R.leaf[1], 0.5).line(11.5, 1, 11.5, 4, R.leaf[1], 0.5));
    });
    s.part((p) => {
      p.ball(11, 13, 7.5, 6.5, R.cream).poly(
        [
          [7, 17],
          [15, 17],
          [11, 23],
        ],
        R.cream[2],
      );
      p.fill((x, y) => (y + Math.sin(x * 1.3) * 0.6 < 11 && p.get(x, y) ? mix(p.get(x, y), R.violet[2], 0.62) : undefined));
      p.detail(() =>
        p.line(8, 18, 12, 18, R.cream[1], 0.5).line(12, 20, 13.5, 20, R.cream[1], 0.5).line(15, 15.5, 17, 15, R.cream[1], 0.5),
      );
    });
    eyes(s, 7, 12, 6);
    s.line(6, 11, 8, 11, INK).line(13, 11, 15, 11, INK).rect(10, 16, 3, 1, INK);
    s.rect(6, 20, 2, 3, R.cream[1]).rect(14, 20, 2, 3, R.cream[1]);
  }),
  // ---- Tanglewood
  capling: sprite(24, 24, (s) => {
    s.part((p) =>
      p
        .ball(12, 17, 5.5, 5.5, R.cream)
        .rect(7, 21, 3, 2, R.cream[1])
        .rect(14, 21, 3, 2, R.cream[1])
        // Gills, in the shadow of the hat.
        .shade(R.cream, (x, y) => (y < 14 ? (Math.floor(x * 1.4) % 2 ? -1.4 : -0.6) : 0)),
    );
    s.part((p) => {
      p.ball(12, 11, 11, 9.5, R.red);
      p.clear(0, 13, 24, 11);
      p.ball(7, 7, 2.2, 1.8, [WHITE, R.cream[2], R.cream[3], WHITE, WHITE]).ball(15, 5, 2.6, 1.8, [
        WHITE,
        R.cream[2],
        R.cream[3],
        WHITE,
        WHITE,
      ]);
      p.ball(19, 10, 1.8, 1.6, [WHITE, R.cream[2], R.cream[2], R.cream[3], WHITE]).rect(10, 10, 3, 2, R.cream[3]);
    });
    eyes(s, 9, 15, 5);
  }),
  mothlamp: sprite(28, 22, (s) => {
    s.part((p) => {
      p.poly(
        [
          [14, 9],
          [2, 1],
          [1, 10],
          [8, 13],
        ],
        R.gold,
      ).poly(
        [
          [13, 12],
          [5, 13],
          [6, 20],
          [12, 17],
        ],
        R.copper,
      );
      p.shade([R.gold, R.copper], (x, y) => {
        // Veins from the root of the wing, and a dark hem.
        const a = Math.atan2(y - 11, x - 14) * 7;
        return Math.abs(Math.sin(a)) < 0.2 ? -0.8 : 0;
      });
      p.ball(5, 6, 2, 2, [INK, R.red[1], R.red[2], R.red[3], R.red[3]]).ball(5, 6, 1, 1, [INK, INK, INK, INK, R.violet[1]]);
      p.detail(() => p.rect(4, 5, 0.5, 0.5, WHITE).ball(8, 16.5, 1, 1, R.red));
      p.mirror();
    });
    s.part((p) =>
      p
        .ball(14, 9, 3.5, 4, R.cream)
        .shade(R.cream, fur(2, 0))
        .ball(14, 15, 2.6, 5, R.gold)
        .shade(R.gold, (_, y) => (((y % 2) + 2) % 2 < 0.6 ? -1 : 0)),
    );
    s.line(12, 4, 10, 1, INK).line(15, 4, 17, 1, INK);
    s.rect(12, 8, 1, 2, INK).rect(15, 8, 1, 2, INK);
  }),
  barkling: sprite(24, 26, (s) => {
    s.part((p) => {
      p.line(6, 9, 3, 4, R.bark[2], 2).line(3, 6, 1, 6, R.bark[2]).line(17, 9, 20, 3, R.bark[1], 2);
      p.ball(3.5, 3, 3, 2.4, R.leaf).ball(20.5, 2.8, 3, 2.6, R.leaf);
    });
    s.part((p) => {
      p.poly(
        [
          [5, 8],
          [19, 8],
          [20, 22],
          [22, 25],
          [2, 25],
          [4, 22],
        ],
        R.bark[2],
      );
      p.rect(5, 8, 3, 15, R.bark[3]).rect(17, 9, 3, 15, R.bark[1]).line(10, 19, 10, 24, R.bark[1]).line(14, 21, 14, 24, R.bark[1]);
      p.shade(R.bark, bark(4));
      p.ball(12, 8, 7.4, 2.6, [R.wood[1], R.wood[3], R.wood[3], R.wood[4], R.wood[4]]);
      p.rect(9, 7, 6, 2, R.wood[2]).rect(10, 7, 4, 1, R.wood[4]);
      // Rings to count.
      p.shade(R.wood, (x, y) => (Math.sin(Math.hypot((x - 11.5) / 2.8, y - 7.5) * 6) < -0.4 ? -0.8 : 0));
      p.detail(() => p.rect(16, 20, 3, 0.5, R.moss[3]).rect(16.5, 20.5, 2, 0.5, R.moss[2]).rect(5, 15, 1.5, 0.5, R.moss[3]));
    });
    s.rect(7, 13, 4, 4, R.bark[0]).rect(14, 13, 4, 4, R.bark[0]);
    embers(s, 8, 14, 7, R.gold[3]);
    s.rect(10, 19, 5, 2, R.bark[0]).set(11, 19, R.bark[3]).set(13, 19, R.bark[3]);
  }),
  // ---- Kettle Hills
  cobble: sprite(26, 22, (s) => {
    for (const x of [3, 18]) s.part((p) => p.ball(x + 2.5, 15, 3.4, 4, R.stone));
    s.part((p) => {
      p.poly(
        [
          [7, 3],
          [14, 1],
          [21, 5],
          [23, 12],
          [19, 18],
          [7, 18],
          [3, 12],
        ],
        R.stone,
      );
      p.poly(
        [
          [7, 3],
          [14, 1],
          [16, 5],
          [9, 7],
        ],
        R.stone[4],
      )
        .line(16, 5, 22, 9, R.stone[1])
        .line(16, 5, 14, 9, R.stone[1])
        .shade(R.stone, rock(7))
        .detail(() =>
          p.line(9, 14, 7, 17, R.stone[0], 0.5).line(9, 14, 11, 15, R.stone[0], 0.5).line(9.5, 14.5, 11, 15.5, R.stone[3], 0.5),
        );
    });
    s.rect(7, 18, 4, 3, R.stone[1]).rect(15, 18, 4, 3, R.stone[1]);
    s.rect(7, 9, 12, 4, R.stone[0]);
    embers(s, 9, 10, 6, R.copper[3]);
    s.rect(4, 6, 2, 2, R.moss[2]).rect(18, 4, 3, 1, R.moss[3]);
  }),
  sootling: sprite(22, 24, (s) => {
    s.part((p) => {
      p.ball(11, 15, 7.5, 7.5, R.copper).poly(
        [
          [4, 13],
          [6, 4],
          [9, 9],
          [12, 0],
          [14, 8],
          [18, 5],
          [18, 14],
        ],
        R.copper[2],
      );
      p.ball(11, 16.5, 5, 5, R.gold).poly(
        [
          [7, 14],
          [10, 8],
          [12, 11],
          [14, 10],
          [15, 15],
        ],
        R.gold[3],
      );
      p.shade([R.copper, R.gold], (x, y) => Math.sin(x * 1.1 + Math.sin(y * 0.7) * 1.4) * 0.45 + (y < 8 ? 0.4 : 0));
      p.detail(() => p.ball(11, 18, 2.6, 2.2, [R.gold[3], R.gold[4], R.gold[4], WHITE, WHITE]));
    });
    eyes(s, 8, 14, 5);
    s.rect(10, 19, 3, 1, R.red[1]);
  }),
  kettlebat: sprite(30, 20, (s) => {
    s.part((p) => {
      p.poly(
        [
          [13, 8],
          [7, 2],
          [1, 5],
          [0, 14],
          [4, 11],
          [6, 15],
          [9, 12],
          [13, 14],
        ],
        R.violet,
      );
      p.line(12, 8, 7, 3, R.violet[1]).line(7, 3, 6, 13, R.violet[1]);
      p.detail(() =>
        p.line(7, 3.5, 2, 12, R.violet[1], 0.5).line(12, 8.5, 9.5, 12, R.violet[1], 0.5).line(7.5, 3, 12.5, 8, R.violet[4], 0.5),
      );
      p.mirror();
    });
    s.part((p) =>
      p
        .poly(
          [
            [9, 6],
            [10, 0],
            [14, 4],
            [16, 4],
            [20, 0],
            [21, 6],
          ],
          R.violet[2],
        )
        .ball(15, 10, 6, 6.5, R.violet)
        .shade(R.violet, fur(6, 0))
        .detail((q) =>
          q
            .poly(
              [
                [11, 5],
                [11, 2],
                [13.5, 5],
              ],
              R.pink[2],
            )
            .poly(
              [
                [19, 5],
                [19, 2],
                [16.5, 5],
              ],
              R.pink[2],
            ),
        ),
    );
    eyes(s, 11, 8, 6);
    s.rect(13, 13, 1, 2, WHITE).rect(16, 13, 1, 2, WHITE).rect(12, 12, 6, 1, INK);
  }),
  // ---- The Sunken Quarter
  squelch: sprite(26, 24, (s) => {
    s.part((p) => {
      for (const [x, y] of [
        [3, 20],
        [9, 21],
        [15, 21],
        [21, 20],
      ] as const)
        p.ball(x + 1, y, 3, 2.8, R.pink);
    });
    s.detail(() => {
      for (const [x, y] of [
        [3, 21.2],
        [5.5, 20.6],
        [9.4, 22],
        [16, 22],
        [21, 21.2],
      ] as const)
        s.ball(x, y, 0.8, 0.7, [R.pink[1], R.pink[1], R.pink[4], R.pink[4], WHITE]);
    });
    s.part((p) => {
      p.ball(13, 10.5, 9.5, 9.5, R.pink).ball(8, 5.5, 1.6, 1.3, [WHITE, WHITE, WHITE, WHITE, WHITE]);
      // Freckles, and the light that comes back up from the water.
      p.detail(() => {
        for (const [x, y, r] of [
          [15.5, 4, 1],
          [18.5, 6, 1.2],
          [17.5, 3, 0.6],
          [20, 9, 0.8],
        ] as const)
          p.ball(x, y, r, r * 0.8, [R.pink[1], R.pink[1], R.pink[1], R.pink[2], R.pink[2]]);
      });
      p.shade(R.pink, (x, y) => (Math.hypot(x - 13, y - 10.5) > 8 && y > 13 && x > 13 ? 0.8 : 0));
    });
    eyes(s, 8, 10, 8);
    s.part((p) => p.ball(13, 16, 2.6, 2.4, R.pink));
    s.rect(12, 15, 2, 2, R.pink[0]);
  }),
  snapjaw: sprite(30, 22, (s) => {
    s.part((p) =>
      p
        .poly(
          [
            [22, 11],
            [29, 4],
            [28, 11],
            [29, 18],
          ],
          R.teal,
        )
        .poly(
          [
            [11, 5],
            [16, 0],
            [20, 5],
          ],
          R.teal,
        ),
    );
    s.part((p) => {
      p.ball(13, 11, 11.5, 7.5, R.teal);
      p.shade(R.teal, (x, y) => (x > 13 ? scales(3, 0.7)(x, y) : 0));
      p.fill((x, y) => (y + Math.sin(x) * 0.3 > 13 && p.get(x, y) ? (y > 15 ? R.cream[1] : R.cream[2]) : undefined));
    });
    s.poly(
      [
        [1, 12],
        [13, 12],
        [11, 15],
        [2, 15],
      ],
      R.red[0],
    );
    for (const x of [2, 5, 8, 11]) s.rect(x, 12, 1, 2, WHITE).rect(x + 1, 14, 1, 1, WHITE);
    s.ball(9, 7.5, 2.6, 2.6, [INK, R.gold[2], R.gold[3], R.gold[4], WHITE]).rect(8, 7, 2, 2, INK);
    s.line(18, 9, 18, 13, R.teal[1]).line(20, 9, 20, 13, R.teal[1]);
    s.detail(() => {
      for (const y of [6.5, 9, 11.5, 14]) s.line(24, 11 + (y - 10.5) * 0.4, 27.5, y + (y - 10.5) * 0.5, R.teal[1], 0.5);
      s.line(14, 4, 16, 1.5, R.teal[1], 0.5).line(16, 4, 17, 2, R.teal[1], 0.5);
    });
  }),
  drowner: sprite(24, 28, (s) => {
    // Town guard armour, still on duty, long since empty.
    s.part((p) => p.rect(8, 23, 3, 4, R.slate[1]).rect(14, 23, 3, 4, R.slate[1]));
    s.part((p) =>
      p
        .ball(12, 18, 7, 6.5, R.slate)
        .rect(11, 13, 2, 10, R.slate[3])
        .rect(6, 20, 12, 1, R.wood[2])
        .shade(R.slate, dents(4))
        .detail((q) =>
          q
            .rect(11, 19.5, 2, 2, R.gold[2])
            .rect(11.5, 20, 1, 1, R.wood[1])
            .line(7, 17, 9, 17.5, R.slate[1], 0.5)
            .line(15, 17.5, 17, 17, R.slate[1], 0.5),
        ),
    );
    s.part((p) => p.ball(5, 16, 3, 3, R.iron).ball(19, 16, 3, 3, R.iron).shade(R.iron, dents(9)));
    s.detail(() => {
      for (const x of [4.5, 18.5]) s.rect(x, 17, 1, 1, R.iron[1]).rect(x, 17, 0.5, 0.5, R.iron[4]);
    });
    s.part((p) =>
      p
        .ball(12, 8, 6.5, 7, R.iron)
        .rect(6, 11, 13, 3, R.iron[2])
        .rect(12, 1, 1, 6, R.iron[4])
        .shade(R.iron, dents(2))
        .detail((q) => {
          q.line(6, 7, 18, 7, R.iron[1], 0.5).line(6, 6.5, 18, 6.5, R.iron[4], 0.5);
          for (const x of [6.5, 17]) q.rect(x, 12, 1, 1, R.iron[1]).rect(x, 12, 0.5, 0.5, R.iron[4]);
        }),
    );
    s.rect(7, 8, 11, 3, INK);
    embers(s, 9, 8, 5, R.teal[4]);
    s.rect(8, 12, 1, 1, INK).rect(11, 12, 1, 1, INK).rect(14, 12, 1, 1, INK);
    s.ball(16.5, 4, 2, 1.7, R.bone).rect(4, 13, 3, 2, R.moss[2]).set(5, 15, R.moss[2]).set(5, 16, R.moss[1]);
  }),
  // ---- Bellfrost
  flurry: sprite(24, 24, (s) => {
    s.part((p) => {
      p.ball(12, 12, 8, 8, R.ice);
      for (const [x, y] of [
        [12, 1],
        [3, 7],
        [21, 7],
        [4, 18],
        [20, 18],
        [12, 22],
      ] as const)
        p.line(12, 12, x, y, R.ice[3], 2)
          .rect(x - 1, y - 1, 3, 3, R.ice[3])
          .set(x, y, WHITE);
      // Cut like a gem, with smaller needles on every arm.
      p.shade(R.ice, (x, y) => {
        const a = Math.atan2(y - 11.5, x - 11.5);
        return Math.hypot(x - 11.5, y - 11.5) < 8 ? Math.cos(a * 6) * 0.45 : 0;
      }).detail(() => {
        for (const [x, y, dx, dy] of [
          [5.5, 8, 0, 2.5],
          [18.5, 8, 0, 2.5],
          [6, 17, 0, -2.5],
          [18, 17, 0, -2.5],
        ] as const)
          p.line(x, y, x + dx, y + dy, R.ice[4], 0.5);
      });
    });
    eyes(s, 8, 10, 6);
    s.ball(12, 16, 1.6, 1.4, [INK, INK, INK, INK, INK]);
  }),
  rimeguard: sprite(28, 28, (s) => {
    s.part((p) =>
      p.poly(
        [
          [21, 25],
          [26, 20],
          [25, 4],
          [22, 1],
          [20, 5],
        ],
        R.ice,
      ),
    );
    s.part((p) => p.rect(9, 23, 4, 4, R.blue[1]).rect(15, 23, 4, 4, R.blue[1]));
    s.part((p) =>
      p
        .ball(14, 18, 8, 6.5, R.blue)
        .rect(13, 13, 2, 10, R.blue[3])
        .detail((q) =>
          q
            .line(7, 19, 21, 19, R.ice[2], 0.5)
            .line(7, 19.5, 21, 19.5, R.blue[1], 0.5)
            .rect(13, 18.5, 2, 2, R.ice[3])
            .rect(13.5, 19, 1, 1, R.blue[1]),
        ),
    );
    s.part((p) =>
      p
        .ball(6, 16, 3.6, 3.6, R.ice)
        .ball(22, 16, 3.6, 3.6, R.ice)
        .shade(R.ice, (x, y) => (Math.abs(((x + y) % 4) - 2) < 0.4 ? -0.7 : 0)),
    );
    s.part((p) =>
      p
        .poly(
          [
            [7, 7],
            [5, 0],
            [11, 3],
            [14, 0],
            [17, 3],
            [23, 0],
            [21, 7],
          ],
          R.ice,
        )
        .ball(14, 9, 7, 6, R.blue),
    );
    s.rect(9, 9, 10, 3, INK);
    embers(s, 10, 9, 6, R.ice[3]);
  }),
  tollwraith: sprite(26, 28, (s) => {
    s.part((p) => {
      p.ball(13, 11, 9, 10, R.night).poly(
        [
          [4, 10],
          [22, 10],
          [23, 27],
          [19, 23],
          [16, 27],
          [13, 23],
          [10, 27],
          [7, 23],
          [3, 27],
        ],
        R.night[2],
      );
      p.rect(5, 12, 2, 10, R.night[3])
        .rect(19, 12, 3, 11, R.night[1])
        .shade(R.night, folds(13, -4, 11, 3));
      p.detail(() => p.line(6.5, 9, 9, 4.5, R.night[4], 0.5).line(9, 4.5, 13, 3.5, R.night[4], 0.5));
    });
    s.ball(13, 11, 6, 6.5, [INK, INK, INK, INK, INK]);
    embers(s, 9, 10, 6, R.ice[2], 3);
    s.part((p) =>
      p
        .poly(
          [
            [10, 22],
            [11, 17],
            [15, 17],
            [16, 22],
          ],
          R.gold,
        )
        .rect(9, 22, 8, 1, R.gold[3])
        .rect(12, 23, 2, 1, R.gold[1])
        .rect(12, 15, 2, 2, R.gold[1]),
    );
  }),
};
