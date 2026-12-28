import { type Colour, INK, R, type Ramp, WHITE } from '../palette.ts';
import { type Surface, sprite } from '../surface.ts';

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
    p.fill((i, j) => {
      if (!p.get(i, j)) return undefined;
      const row = j - y;
      if (row === 0) return ramp[4];
      if (row % 4 === 3) return ramp[1];
      return (i + (Math.floor(row / 4) % 2) * 3) % 6 === 0 ? ramp[1] : row % 4 === 0 ? ramp[3] : undefined;
    });
  });
}

/** Plaster between dark timbers. */
function walls(s: Surface, x: number, y: number, w: number, h: number, ramp: Ramp = R.cream, beam: Ramp = R.wood): void {
  s.part((p) => {
    p.rect(x, y, w, h, ramp[2])
      .rect(x, y, w, 2, ramp[1])
      .rect(x + w - 3, y, 3, h, ramp[1]);
    p.rect(x, y, 2, h, beam[2])
      .rect(x + w - 2, y, 2, h, beam[1])
      .rect(x, y + h - 2, w, 2, R.stone[2])
      .rect(x, y + h - 1, w, 1, R.stone[1]);
  });
}

const door = (s: Surface, x: number, y: number): Surface =>
  s
    .rect(x, y, 6, 8, R.wood[0])
    .rect(x + 1, y + 1, 4, 7, R.wood[2])
    .rect(x + 1, y + 1, 1, 7, R.wood[3])
    .set(x + 4, y + 5, R.gold[3]);
const pane = (s: Surface, x: number, y: number, w = 5, h = 5): Surface =>
  s
    .rect(x, y, w, h, R.wood[1])
    .rect(x + 1, y + 1, w - 2, h - 2, R.gold[3])
    .rect(x + 1, y + 1, 1, 1, R.gold[4]);

export const village: Record<string, Surface> = {
  beehive: sprite(28, 24, (s) => {
    s.rect(1, 19, 26, 2, R.wood[2]).rect(1, 21, 26, 1, R.wood[1]).rect(3, 22, 2, 2, R.wood[1]).rect(23, 22, 2, 2, R.wood[1]);
    for (const [x, top, r] of [
      [8, 4, 6.5],
      [20, 8, 5.5],
    ] as const)
      s.part((p) => {
        p.ball(x, 19, r, 19 - top, R.gold).fill((_, y) => (y >= 19 ? 0 : undefined));
        for (let y = 19; y < 24; y++) for (let i = 0; i < 28; i++) p.data[y * 28 + i] = 0;
        p.fill((i, y) => (p.get(i, y) && (y - top) % 3 === 2 ? R.gold[1] : undefined));
        p.ball(x, 16.5, 1.7, 1.7, flat(INK));
      });
    s.rect(14, 3, 2, 1, R.gold[3]).set(14, 2, WHITE).rect(24, 5, 2, 1, R.gold[3]).set(25, 4, WHITE);
  }),
  henhouse: sprite(32, 28, (s) => {
    s.rect(5, 22, 2, 5, R.wood[1]).rect(20, 22, 2, 5, R.wood[1]);
    s.part((p) => {
      p.rect(3, 11, 21, 12, R.red[2]).rect(21, 11, 3, 12, R.red[1]);
      for (let x = 6; x < 23; x += 4) p.rect(x, 11, 1, 12, R.red[1]);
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
      .line(10, 25, 15, 25, R.wood[1]);
    s.part((p) => {
      p.ball(26, 23, 4, 3.4, R.cream).ball(29, 19, 2, 2.2, R.cream).rect(28, 16, 2, 2, R.red[2]);
      p.rect(31, 19, 1, 1, R.gold[3]).set(29, 18, INK).line(24, 22, 27, 23, R.cream[1]);
    });
  }),
  plot: sprite(32, 26, (s) => {
    s.part((p) => {
      p.rect(1, 6, 30, 18, R.hair[1]);
      for (let y = 9; y < 24; y += 5) p.rect(2, y, 28, 2, R.hair[2]).rect(2, y + 2, 28, 1, R.hair[0]);
    });
    for (const [x, y] of [
      [4, 5],
      [11, 5],
      [18, 5],
      [25, 5],
    ] as const)
      s.part((p) => p.ball(x + 1, y + 2, 3, 2.6, R.leaf));
    for (const [x, y] of [
      [5, 11],
      [14, 11],
      [23, 11],
    ] as const)
      s.part((p) => p.ball(x + 2, y + 2, 3.6, 2.8, R.copper).rect(x + 1, y - 1, 2, 1, R.leaf[2]));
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
      p.rect(9, 36, 19, 3, R.stone[2]).rect(9, 38, 19, 1, R.stone[1]);
    });
    s.part((p) => p.ball(18, 13, 8, 7, R.red).rect(10, 13, 16, 2, R.red[1]));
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
      }
      p.ball(18, 13, 2, 2, R.wood);
    });
  }),
  bakery: sprite(34, 34, (s) => {
    s.part((p) => p.rect(24, 1, 5, 12, R.stone[2]).rect(24, 1, 2, 12, R.stone[3]).rect(23, 1, 7, 2, R.stone[1]));
    walls(s, 3, 15, 28, 18);
    roof(s, 0, 5, 34, 11, R.copper);
    door(s, 7, 24);
    pane(s, 17, 20, 11, 7);
    s.rect(16, 27, 13, 2, R.wood[3]).ball(20, 25.5, 2.4, 1.6, R.copper).ball(25, 25.5, 2.4, 1.6, R.copper);
  }),
  fishmonger: sprite(34, 28, (s) => {
    s.rect(3, 9, 2, 18, R.wood[2]).rect(29, 9, 2, 18, R.wood[1]);
    s.part((p) =>
      p
        .rect(3, 17, 28, 9, R.wood[2])
        .rect(3, 17, 28, 2, R.wood[3])
        .rect(3, 25, 28, 1, R.wood[1])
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
        p.ball(x, 16, 3.4, 2, m).poly(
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
        .line(14, 1, 3, 14, R.violet[3]),
    );
    s.part((p) => p.ball(15, 21, 7.5, 7.5, flat(R.gold[2])));
    s.ball(15, 21, 6, 6, flat(R.cream[4]))
      .line(14, 20, 14, 17, INK)
      .line(14, 21, 18, 22, INK)
      .rect(14, 16, 1, 1, R.gold[1])
      .rect(14, 25, 1, 1, R.gold[1])
      .rect(10, 21, 1, 1, R.gold[1])
      .rect(19, 20, 1, 1, R.gold[1]);
    door(s, 12, 34);
    pane(s, 6, 32, 5, 6);
    pane(s, 19, 32, 5, 6);
  }),
  observatory: sprite(36, 40, (s) => {
    s.part((p) => p.line(20, 12, 31, 2, R.gold[2], 4).line(20, 12, 31, 2, R.gold[3], 1).rect(30, 1, 5, 5, R.gold[1]));
    s.part((p) => {
      p.ball(18, 20, 13.5, 13, R.blue);
      for (let y = 21; y < 40; y++) for (let x = 0; x < 36; x++) p.data[y * 36 + x] = 0;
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
    door(s, 15, 30);
    pane(s, 8, 27, 5, 6);
    pane(s, 23, 27, 5, 6);
  }),
  foundry: sprite(40, 46, (s) => {
    s.part((p) => p.rect(31, 6, 6, 30, R.stone[1]).rect(31, 6, 2, 30, R.stone[2]).rect(30, 5, 8, 3, R.stone[2]));
    s.part((p) => p.rect(5, 12, 3, 16, R.wood[2]).rect(24, 12, 3, 16, R.wood[1]));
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
        .line(13, 13, 11, 20, R.gold[4]),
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
    s.part((p) => p.rect(26, 2, 5, 10, R.stone[2]).rect(26, 2, 2, 10, R.stone[3]));
    walls(s, 4, 16, 28, 17);
    roof(s, 0, 4, 36, 13, R.red);
    door(s, 15, 25);
    pane(s, 7, 21, 6, 6);
    pane(s, 23, 21, 6, 6);
    s.rect(6, 28, 8, 2, R.leaf[2]).set(7, 27, R.pink[3]).set(10, 27, R.gold[3]).set(12, 27, R.pink[3]);
  }),
};
