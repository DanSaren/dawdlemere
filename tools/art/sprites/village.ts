import { noise } from '../noise.ts';
import { type Colour, INK, placeOf, R, type Ramp, toneAt, WHITE } from '../palette.ts';
import { type Surface, sprite } from '../surface.ts';
import { bricks, dents, grain, planks, scales } from '../texture.ts';

const flat = (c: Colour): Ramp => [c, c, c, c, c];

/** A gabled roof seen from the front, with rows of shingles. */
function roof(s: Surface, x: number, y: number, w: number, h: number, ramp: Ramp): void {
  s.part((p) => {
    p.poly(
      [
        [x, y + h],
        [x + 5, y],
        [x + w - 5, y],
        [x + w, y + h],
      ],
      ramp[2],
    );
    // Shingles: rounded at the foot, each a little different, every row in the shadow of the one above.
    p.fill((i, j) => {
      if (!p.get(i, j)) return undefined;
      const down = j - y + 0.5;
      if (down < 0.8) return ramp[4];
      const row = Math.floor(down / 3);
      const v = down - row * 3;
      const across = i - x + (row % 2) * 2 + 40;
      const n = Math.floor(across / 4);
      const u = across - n * 4;
      const foot = 2.75 - ((u - 2) / 2) ** 2 * 0.9;
      if (v > foot) return ramp[1];
      if (u < 0.45) return toneAt(ramp, 1.5);
      const own = ((n * 7 + row * 5) % 4) * 0.25 - 0.4;
      return toneAt(ramp, 2 + own + (v < 0.7 ? -0.6 : v > foot - 0.9 ? 0.7 : 0) + (i < x + w * 0.35 ? 0.3 : i > x + w * 0.75 ? -0.4 : 0));
    });
  });
}

/** Plaster between dark timbers. */
function walls(s: Surface, x: number, y: number, w: number, h: number, ramp: Ramp = R.cream, beam: Ramp = R.wood): void {
  s.part((p) => {
    p.rect(x, y, w, h, ramp[2])
      .rect(x, y, w, 2, ramp[1])
      .rect(x + w - 3, y, 3, h, ramp[1]);
    // Plaster wears off here and there; cut stone shows its courses.
    if (ramp === R.stone) p.shade(ramp, bricks(5, 3, w));
    else p.shade(ramp, (i, j) => (noise(i, j, 3.4, w) > 0.82 ? -0.5 : noise(i, j, 6, w + 1) > 0.7 ? 0.5 : 0));
    p.rect(x, y, 2, h, beam[2])
      .rect(x + w - 2, y, 2, h, beam[1])
      .shade(beam, grain(false, 3))
      .rect(x, y + h - 2, w, 2, R.stone[2])
      .rect(x, y + h - 1, w, 1, R.stone[1])
      .detail(() => {
        for (let i = x + 3; i < x + w; i += 4) p.rect(i, y + h - 2, 0.5, 2, R.stone[0]);
        p.rect(x, y + h - 2, w, 0.5, R.stone[3]);
      });
  });
}

const door = (s: Surface, x: number, y: number): Surface =>
  s
    .rect(x, y, 6, 8, R.wood[0])
    .rect(x + 1, y + 1, 4, 7, R.wood[2])
    .rect(x + 1, y + 1, 1, 7, R.wood[3])
    .set(x + 4, y + 5, R.gold[3])
    .detail((p) =>
      p
        .rect(x + 2.5, y + 1, 0.5, 7, R.wood[1])
        .rect(x + 3.5, y + 1, 0.5, 7, R.wood[1])
        .rect(x + 1, y + 2, 3, 0.5, R.iron[1])
        .rect(x + 1, y + 6.5, 3, 0.5, R.iron[1])
        .rect(x + 4, y + 5, 0.5, 0.5, R.gold[4])
        .rect(x - 0.5, y + 7.5, 7, 0.5, R.stone[3]),
    );
const pane = (s: Surface, x: number, y: number, w = 5, h = 5): Surface =>
  s
    .rect(x, y, w, h, R.wood[1])
    .rect(x + 1, y + 1, w - 2, h - 2, R.gold[3])
    .rect(x + 1, y + 1, 1, 1, R.gold[4])
    .detail((p) => {
      // Warm inside, a cross of wood, and a sill to lean on.
      p.rect(x + 1, y + h - 2.5, w - 2, 1.5, R.gold[2]).rect(x + 1, y + 1, w - 2, 0.5, R.gold[4]);
      p.rect(x + w / 2 - 0.25, y + 1, 0.5, h - 2, R.wood[1]).rect(x + 1, y + h / 2 - 0.25, w - 2, 0.5, R.wood[1]);
      p.rect(x - 0.5, y + h - 0.5, w + 1, 0.5, R.wood[3]);
    });

export const village: Record<string, Surface> = {
  beehive: sprite(28, 24, (s) => {
    s.rect(1, 19, 26, 2, R.wood[2])
      .rect(1, 21, 26, 1, R.wood[1])
      .shade(R.wood, grain(true, 2))
      .rect(3, 22, 2, 2, R.wood[1])
      .rect(23, 22, 2, 2, R.wood[1]);
    for (const [x, top, r] of [
      [8, 4, 6.5],
      [20, 8, 5.5],
    ] as const)
      s.part((p) => {
        p.ball(x, 19, r, 19 - top, R.gold).clear(0, 19, 28, 5);
        // Coils of straw, each round on its own, with a stitch here and there.
        p.fill((i, y) => {
          const c = p.get(i, y);
          if (!c) return undefined;
          const v = (((y - top + 0.5) % 3) + 3) % 3;
          const at = placeOf(c)[1];
          if (v > 2.4) return R.gold[1];
          return toneAt(R.gold, at + (v < 0.8 ? 0.5 : v > 1.6 ? -0.5 : 0) - ((((i * 2 + y) % 5) + 5) % 5 < 0.6 ? 0.5 : 0));
        });
        p.ball(x, 16.5, 1.7, 1.7, flat(INK));
      });
    s.rect(14, 3, 2, 1, R.gold[3]).set(14, 2, WHITE).rect(24, 5, 2, 1, R.gold[3]).set(25, 4, WHITE);
    s.detail(() => s.rect(14.5, 3, 0.5, 1, INK).rect(15.5, 3, 0.5, 1, INK).rect(24.5, 5, 0.5, 1, INK).rect(25.5, 5, 0.5, 1, INK));
  }),
  henhouse: sprite(32, 28, (s) => {
    s.rect(5, 22, 2, 5, R.wood[1]).rect(20, 22, 2, 5, R.wood[1]);
    s.part((p) => {
      p.rect(3, 11, 21, 12, R.red[2]).rect(21, 11, 3, 12, R.red[1]);
      p.shade(R.red, planks(2, false, 2));
      for (let x = 6; x < 23; x += 4) p.rect(x, 11, 0.5, 12, R.red[1]);
    });
    roof(s, 0, 2, 27, 9, R.wood);
    s.rect(8, 14, 7, 9, INK)
      .poly(
        [
          [8, 23],
          [15, 23],
          [20, 28],
          [13, 28],
        ],
        R.wood[3],
      )
      .line(10, 25, 15, 25, R.wood[1])
      .detail((p) =>
        p
          .line(9.5, 24, 14.5, 24, R.wood[1], 0.5)
          .line(12, 26.5, 17.5, 26.5, R.wood[1], 0.5)
          .rect(8, 14, 0.5, 9, R.red[0])
          .rect(8.5, 21, 6, 2, R.gold[1])
          .rect(9, 21, 2, 0.5, R.gold[3])
          .rect(12, 21.5, 2, 0.5, R.gold[3]),
      );
    s.part((p) => {
      p.ball(26, 23, 4, 3.4, R.cream).shade(R.cream, scales(2, 0.7)).ball(29, 19, 2, 2.2, R.cream).rect(28, 16, 2, 2, R.red[2]);
      p.rect(31, 19, 1, 1, R.gold[3]).set(29, 18, INK).line(24, 22, 27, 23, R.cream[1]);
    });
  }),
  plot: sprite(32, 26, (s) => {
    s.part((p) => {
      p.rect(1, 6, 30, 18, R.hair[1]);
      for (let y = 9; y < 24; y += 5) p.rect(2, y, 28, 2, R.hair[2]).rect(2, y + 2, 28, 1, R.hair[0]);
      p.shade(R.hair, (x, y) => (noise(x, y, 1.4, 4) > 0.66 ? 0.8 : noise(x, y, 1.4, 4) < 0.3 ? -0.6 : 0));
    });
    for (const [x, y] of [
      [4, 5],
      [11, 5],
      [18, 5],
      [25, 5],
    ] as const)
      s.part((p) =>
        p.ball(x + 1, y + 2, 3, 2.6, R.leaf).shade(R.leaf, (i, j) => (Math.sin(Math.atan2(j - y - 3, i - x - 0.5) * 7) < -0.5 ? -0.8 : 0)),
      );
    for (const [x, y] of [
      [5, 11],
      [14, 11],
      [23, 11],
    ] as const)
      s.part((p) =>
        p
          .ball(x + 2, y + 2, 3.6, 2.8, R.copper)
          .shade(R.copper, (i) => (Math.sin((i - x - 1.5) * 2.7) < -0.7 ? -0.9 : 0))
          .rect(x + 1, y - 1, 2, 1, R.leaf[2]),
      );
    for (const x of [4, 10, 16, 22, 28])
      s.line(x, 20, x - 2, 16, R.leaf[3])
        .line(x, 20, x + 1, 15, R.leaf[2])
        .rect(x - 1, 20, 2, 2, R.red[3]);
  }),
  windmill: sprite(36, 40, (s) => {
    s.part((p) => {
      p.poly(
        [
          [11, 14],
          [25, 14],
          [28, 39],
          [8, 39],
        ],
        R.cream[2],
      ).poly(
        [
          [21, 14],
          [25, 14],
          [28, 39],
          [23, 39],
        ],
        R.cream[1],
      );
      p.shade(R.cream, (x, y) => (noise(x, y, 3.2, 8) > 0.72 ? -0.6 : 0));
      p.rect(9, 36, 19, 3, R.stone[2])
        .rect(9, 38, 19, 1, R.stone[1])
        .shade(R.stone, bricks(4, 1.5, 3));
    });
    s.part((p) => p.ball(18, 13, 8, 7, R.red).shade(R.red, scales(3, 0.8)).rect(10, 13, 16, 2, R.red[1]));
    door(s, 15, 31);
    pane(s, 16, 22, 4, 5);
    s.part((p) => {
      for (const [dx, dy] of [
        [1, -1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        p.line(18, 13, 18 + dx * 15, 13 + dy * 12, R.wood[2]);
        p.poly(
          [
            [18 + dx * 5, 13 + dy * 3],
            [18 + dx * 15, 13 + dy * 11],
            [18 + dx * 11, 13 + dy * 14.5],
            [18 + dx * 3, 13 + dy * 7],
          ],
          R.cream[3],
        );
        p.line(18 + dx * 4, 13 + dy * 5, 18 + dx * 12, 13 + dy * 12, R.cream[1]);
        // The lattice under the canvas.
        p.detail(() => {
          for (const t of [0.15, 0.4, 0.65, 0.9])
            p.line(18 + dx * (5 + 10 * t), 13 + dy * (3 + 8 * t), 18 + dx * (3 + 8 * t), 13 + dy * (7 + 7.5 * t), R.cream[1], 0.5);
        });
      }
      p.ball(18, 13, 2, 2, R.wood);
    });
  }),
  bakery: sprite(34, 34, (s) => {
    s.part((p) =>
      p
        .rect(24, 1, 5, 12, R.stone[2])
        .rect(24, 1, 2, 12, R.stone[3])
        .shade(R.stone, bricks(3, 2, 5))
        .rect(23, 1, 7, 2, R.stone[1]),
    );
    walls(s, 3, 15, 28, 18);
    roof(s, 0, 5, 34, 11, R.copper);
    door(s, 7, 24);
    pane(s, 17, 20, 11, 7);
    s.rect(16, 27, 13, 2, R.wood[3]).ball(20, 25.5, 2.4, 1.6, R.copper).ball(25, 25.5, 2.4, 1.6, R.copper);
    s.detail(() => {
      for (const x of [19, 20.5, 24, 25.5]) s.line(x, 24.5, x + 0.5, 25.5, R.copper[1], 0.5);
    });
  }),
  fishmonger: sprite(34, 28, (s) => {
    s.rect(3, 9, 2, 18, R.wood[2]).rect(29, 9, 2, 18, R.wood[1]);
    s.part((p) =>
      p
        .rect(3, 17, 28, 9, R.wood[2])
        .rect(3, 17, 28, 2, R.wood[3])
        .rect(3, 25, 28, 1, R.wood[1])
        .shade(R.wood, grain(true, 6))
        .line(12, 19, 12, 24, R.wood[1])
        .line(21, 19, 21, 24, R.wood[1]),
    );
    s.part((p) => {
      for (let i = 0; i < 6; i++)
        p.poly(
          [
            [4 + i * 4.4, 2],
            [8.4 + i * 4.4, 2],
            [5.4 + i * 5.4, 11],
            [0.6 + i * 5.4, 11],
          ],
          i % 2 ? R.cream[3] : R.blue[2],
        ).ball(3 + i * 5.4, 11, 2.7, 2.4, i % 2 ? flat(R.cream[2]) : flat(R.blue[1]));
    });
    for (const [x, m] of [
      [8, R.iron],
      [16, R.red],
      [24, R.teal],
    ] as const)
      s.part((p) =>
        p
          .ball(x, 16, 3.4, 2, m)
          .shade(m, (i, j) => (i > x - 1 ? scales(1.6, 0.8)(i, j) : 0))
          .poly(
            [
              [x + 2, 16],
              [x + 5, 14],
              [x + 5, 18],
            ],
            m[2],
          ),
      ).set(x - 2, 15, INK);
  }),
  alehouse: sprite(38, 40, (s) => {
    walls(s, 4, 24, 28, 15);
    walls(s, 2, 12, 32, 13);
    s.line(6, 23, 12, 15, R.wood[2]).line(29, 23, 23, 15, R.wood[2]);
    roof(s, 0, 2, 36, 11, R.teal);
    pane(s, 14, 16, 8, 6).rect(18, 17, 1, 4, R.wood[1]);
    door(s, 15, 30);
    pane(s, 7, 28, 6, 6);
    pane(s, 23, 28, 6, 6);
    s.rect(31, 26, 6, 1, R.wood[1]);
    s.part((p) => p.rect(33, 28, 4, 5, R.gold[2]).rect(33, 27, 4, 2, WHITE).rect(33, 29, 1, 4, R.gold[3]));
  }),
  clockmaker: sprite(30, 44, (s) => {
    walls(s, 4, 15, 22, 28, R.stone, R.wood);
    s.part((p) =>
      p
        .poly(
          [
            [1, 16],
            [15, 0],
            [29, 16],
          ],
          R.violet,
        )
        .line(15, 1, 27, 15, R.violet[1])
        .line(14, 1, 3, 14, R.violet[3])
        .shade(R.violet, scales(3, 0.8)),
    );
    s.part((p) => p.ball(15, 21, 7.5, 7.5, flat(R.gold[2])));
    s.ball(15, 21, 6, 6, flat(R.cream[4]))
      .line(14, 20, 14, 17, INK)
      .line(14, 21, 18, 22, INK)
      .rect(14, 16, 1, 1, R.gold[1])
      .rect(14, 25, 1, 1, R.gold[1])
      .rect(10, 21, 1, 1, R.gold[1])
      .rect(19, 20, 1, 1, R.gold[1])
      .detail((q) => {
        for (let i = 0; i < 12; i++)
          q.rect(14.75 + Math.cos((i / 6) * Math.PI) * 5, 20.75 + Math.sin((i / 6) * Math.PI) * 5, 0.5, 0.5, R.wood[1]);
        q.rect(14.5, 20.5, 1, 1, R.red[2]);
      });
    door(s, 12, 34);
    pane(s, 6, 32, 5, 6);
    pane(s, 19, 32, 5, 6);
  }),
  observatory: sprite(36, 40, (s) => {
    s.part((p) => p.line(20, 12, 31, 2, R.gold[2], 4).line(20, 12, 31, 2, R.gold[3], 1).rect(30, 1, 5, 5, R.gold[1]));
    s.part((p) => {
      p.ball(18, 20, 13.5, 13, R.blue);
      // Plates of glazed copper, riveted along the ribs.
      p.shade(R.blue, (x, y) =>
        Math.abs(((Math.atan2(x - 17.5, 20 - y) * 5.2 + 40) % 2) - 1) < 0.07 || Math.abs(y - 13) < 0.3 ? -0.9 : 0,
      );
      p.clear(0, 21, 36, 19);
      p.poly(
        [
          [17, 7],
          [23, 9],
          [24, 21],
          [18, 21],
        ],
        INK,
      )
        .set(20, 12, WHITE)
        .set(21, 17, R.gold[4]);
    });
    walls(s, 5, 21, 26, 18, R.stone, R.slate);
    s.rect(3, 20, 30, 3, R.gold[2]).rect(3, 20, 30, 1, R.gold[3]);
    s.detail(() => {
      for (let x = 4; x < 33; x += 3) s.rect(x, 21.5, 0.5, 0.5, R.gold[4]).rect(x, 22, 0.5, 0.5, R.gold[1]);
    });
    door(s, 15, 30);
    pane(s, 8, 27, 5, 6);
    pane(s, 23, 27, 5, 6);
  }),
  foundry: sprite(40, 46, (s) => {
    s.part((p) =>
      p
        .rect(31, 6, 6, 30, R.stone[1])
        .rect(31, 6, 2, 30, R.stone[2])
        .shade(R.stone, bricks(3, 2.5, 8))
        .rect(30, 5, 8, 3, R.stone[2]),
    );
    s.part((p) => p.rect(5, 12, 3, 16, R.wood[2]).rect(24, 12, 3, 16, R.wood[1]).shade(R.wood, grain(false, 4)));
    s.part((p) =>
      p
        .poly(
          [
            [13, 11],
            [19, 11],
            [22, 19],
            [25, 24],
            [7, 24],
            [10, 19],
          ],
          R.gold,
        )
        .rect(7, 23, 18, 2, R.gold[1])
        .line(13, 13, 11, 20, R.gold[4])
        .shade(R.gold, dents(6))
        .detail((q) => q.line(10, 18, 22, 18, R.gold[1], 0.5).line(10, 18.5, 22, 18.5, R.gold[4], 0.5)),
    ).rect(15, 25, 3, 2, R.gold[1]);
    roof(s, 1, 2, 30, 9, R.red);
    walls(s, 2, 28, 34, 17, R.stone, R.slate);
    s.poly(
      [
        [13, 45],
        [13, 36],
        [16, 32],
        [22, 32],
        [25, 36],
        [25, 45],
      ],
      INK,
    )
      .ball(19, 43, 5, 5, flat(R.copper[2]))
      .ball(19, 44, 3, 3.5, flat(R.gold[4]));
    s.rect(5, 44, 6, 1, R.copper[2]);
    pane(s, 5, 33, 5, 5);
    pane(s, 28, 33, 5, 5);
  }),
  cottage: sprite(36, 34, (s) => {
    s.part((p) =>
      p
        .rect(26, 2, 5, 10, R.stone[2])
        .rect(26, 2, 2, 10, R.stone[3])
        .shade(R.stone, bricks(3, 2, 5)),
    );
    walls(s, 4, 16, 28, 17);
    roof(s, 0, 4, 36, 13, R.red);
    door(s, 15, 25);
    pane(s, 7, 21, 6, 6);
    pane(s, 23, 21, 6, 6);
    s.rect(6, 28, 8, 2, R.leaf[2]).set(7, 27, R.pink[3]).set(10, 27, R.gold[3]).set(12, 27, R.pink[3]);
  }),
};
