/** Signs for what a skill teaches along the way, where nothing in the world already says it. */
import { INK, R, type Ramp, WHITE } from '../palette.ts';
import { icon, type Surface } from '../surface.ts';

type Point = readonly [number, number];

/** Something said, on paper or in the dark. */
const speech = (s: Surface, ramp: Ramp): void => {
  s.part((p) =>
    p
      .rect(2, 1, 12, 10, ramp[3])
      .rect(1, 2, 14, 8, ramp[3])
      .poly(
        [
          [4, 10],
          [9, 10],
          [3, 15],
        ],
        ramp[3],
      ),
  );
};
const HEART: readonly Point[] = [
  [0, 5.6],
  [-4.6, 1],
  [-4.6, -1.6],
  [-2.6, -3.4],
  [0, -1.6],
  [2.6, -3.4],
  [4.6, -1.6],
  [4.6, 1],
];
const heart = (s: Surface, x: number, y: number, k = 1): void => {
  s.part((p) =>
    p.poly(
      HEART.map(([hx, hy]): Point => [x + hx * k, y + hy * k]),
      R.red,
    ),
  );
  s.rect(x - 3 * k, y - 1.6 * k, 1, 1, R.red[4]);
};
const sparkle = (s: Surface, x: number, y: number, colour = R.gold[4], r = 2): void => {
  s.rect(x - r, y, r * 2 + 1, 1, colour).rect(x, y - r, 1, r * 2 + 1, colour);
};

export const knacks: Record<string, Surface> = {
  'knack-opener': icon((s) => {
    speech(s, R.cream);
    s.rect(7, 2.5, 2.5, 5, R.red[2]).rect(7, 8.5, 2.5, 1.5, R.red[2]);
  }),
  'knack-lastword': icon((s) => {
    speech(s, R.night);
    s.part((p) => p.ball(8, 5.4, 3.6, 3, R.bone).rect(6, 7, 4, 2, R.bone[3]))
      .rect(6, 5, 1.5, 1.5, INK)
      .rect(8.5, 5, 1.5, 1.5, INK)
      .rect(7.5, 8, 1, 1, INK);
  }),
  'knack-dizzy': icon((s) => {
    s.part((p) => p.ball(8, 10, 4.6, 4.4, R.stone));
    s.line(5.5, 9, 7, 10.5, INK).line(7, 9, 5.5, 10.5, INK).line(9, 9, 10.5, 10.5, INK).line(10.5, 9, 9, 10.5, INK);
    s.rect(7, 12.5, 2.5, 0.5, INK);
    for (const [x, y] of [
      [2, 5],
      [8, 2],
      [13, 5],
    ] as const)
      sparkle(s, x, y, R.gold[3], 1.5);
  }),
  'knack-watchful': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [2, 1],
          [14, 1],
          [14, 8],
          [8, 15],
          [2, 8],
        ],
        R.blue,
      ),
    );
    s.part((p) =>
      p.poly(
        [
          [3, 6.5],
          [8, 3],
          [13, 6.5],
          [8, 10],
        ],
        WHITE,
      ),
    );
    s.part((p) => p.ball(8, 6.5, 2, 2, R.leaf)).rect(7.5, 6, 1, 1, INK);
  }),
  'knack-parry': icon((s) => {
    for (const [a, b, t] of [
      [2, 13, 1],
      [14, 3, -1],
    ] as const) {
      s.part((p) => p.line(a + t, 13, b, 2, R.iron[3], 2)).line(a + t, 13, b, 2, WHITE, 0.5);
      s.part((p) => p.line(a - t, 9.5, a + t * 4, 13.5, R.gold[3], 1.5));
      s.part((p) => p.line(a + t, 13, a - t * 0.5, 15, R.wood[3], 1.5));
    }
    sparkle(s, 7.5, 6.5, WHITE, 3);
    sparkle(s, 7.5, 6.5, R.gold[4], 1);
  }),
  'knack-nottoday': icon((s) => {
    heart(s, 8, 8, 1.45);
    s.part((p) => p.line(4, 11, 12, 5, R.cream[3], 3.5));
    s.rect(7, 7, 1, 1, R.cream[1]).rect(8.5, 8, 1, 1, R.cream[1]).rect(5, 10, 0.5, 0.5, R.cream[1]).rect(11, 5.5, 0.5, 0.5, R.cream[1]);
  }),
  'knack-hearts': icon((s) => {
    heart(s, 8, 4.8, 0.85);
    heart(s, 4.4, 10.8, 0.85);
    heart(s, 11.6, 10.8, 0.85);
  }),
  'knack-nest': icon((s) => {
    for (const [x, c] of [
      [5, R.ice],
      [11, R.ice],
      [8, R.gold],
    ] as const)
      s.part((p) => p.ball(x, c === R.gold ? 6.4 : 7.4, 2.5, 3.2, c));
    s.part((p) =>
      p.poly(
        [
          [1, 8],
          [15, 8],
          [13, 13],
          [10, 15],
          [6, 15],
          [3, 13],
        ],
        R.wood,
      ),
    );
    for (const [x, y, w] of [
      [2.5, 9.5, 5],
      [8, 10.5, 5],
      [4, 12, 5],
      [7, 13.5, 4],
    ] as const)
      s.line(x, y, x + w, y - 1, R.wood[4], 0.5);
    s.line(1, 9, 0, 6, R.wood[2], 0.5).line(14.5, 9, 15.5, 7, R.wood[3], 0.5);
    sparkle(s, 12, 2.5);
  }),
  'knack-shavings': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [1, 11],
          [15, 11],
          [14, 15],
          [2, 15],
        ],
        R.wood,
      ),
    );
    s.line(3, 13, 12, 13, R.wood[4], 0.5);
    for (const [x, y, r] of [
      [5, 6.5, 3.6],
      [11, 7.4, 2.8],
    ] as const) {
      s.part((p) => p.ball(x, y, r, r, R.cream));
      s.ball(x, y, r - 1.2, r - 1.2, R.wood).ball(x + 0.4, y + 0.4, r - 2, r - 2, R.cream);
    }
    s.line(8, 2, 10, 1, R.cream[2], 1).line(13, 3, 14, 2, R.cream[3], 1);
  }),
  'knack-planks': icon((s) => {
    for (const [x, y, ramp] of [
      [1, 11, R.wood],
      [2, 7, R.copper],
      [1, 3, R.wood],
    ] as const) {
      s.part((p) => p.box(x, y, 13, 4, ramp));
      s.line(x + 2, y + 1.5, x + 8, y + 1.5, ramp[4], 0.5).line(x + 5, y + 2.5, x + 11, y + 2.5, ramp[1], 0.5);
      s.rect(x + 0.5, y + 1.5, 1, 1, ramp[0]).rect(x + 11.5, y + 1.5, 1, 1, ramp[0]);
    }
  }),
  'knack-chest': icon((s) => {
    s.part((p) => p.box(1, 7, 14, 8, R.wood));
    s.part((p) =>
      p.poly(
        [
          [1, 7],
          [2, 3],
          [5, 1],
          [11, 1],
          [14, 3],
          [15, 7],
        ],
        R.copper,
      ),
    );
    s.rect(1, 6.5, 14, 1.5, R.gold[2]).rect(1, 6.5, 14, 0.5, R.gold[4]);
    s.rect(3, 2, 1.5, 13, R.gold[2]).rect(11.5, 2, 1.5, 13, R.gold[2]).rect(3, 2, 0.5, 13, R.gold[4]).rect(11.5, 2, 0.5, 13, R.gold[4]);
    s.part((p) => p.rect(6.5, 6, 3, 4, R.gold[3])).rect(7.5, 7.5, 1, 1.5, INK);
  }),
  'knack-scarecrow': icon((s) => {
    s.line(8, 8, 8, 15.5, R.wood[2], 1.5);
    s.part((p) => p.line(1, 9, 15, 9, R.wood[3], 1.5));
    s.part((p) =>
      p.poly(
        [
          [4, 8],
          [12, 8],
          [11, 13],
          [5, 13],
        ],
        R.red,
      ),
    );
    s.rect(6, 10, 2, 2, R.blue[3]);
    s.part((p) => p.ball(8, 5.4, 3, 2.8, R.cream));
    s.rect(6.5, 5, 1, 1, INK).rect(8.5, 5, 1, 1, INK).rect(7, 6.8, 2.5, 0.5, R.red[1]);
    s.part((p) =>
      p
        .poly(
          [
            [5.5, 3.5],
            [7, 0],
            [9.5, 0.5],
            [10.5, 3.5],
          ],
          R.wood,
        )
        .rect(3, 3, 10, 1, R.wood[3]),
    );
    for (const x of [1, 14]) s.line(x, 9, x, 11, R.gold[3], 0.5).line(x + 1, 9, x + 1, 11, R.gold[4], 0.5);
  }),
  'knack-measure': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [1, 12],
          [12, 1],
          [15, 4],
          [4, 15],
        ],
        R.gold,
      ),
    );
    for (let i = 0; i < 6; i++) {
      const [x, y] = [2.4 + i * 1.8, 11.2 - i * 1.8];
      const long = i % 2 ? 1 : 2;
      s.line(x, y, x + long, y + long, R.gold[0], 0.5);
    }
  }),
  'knack-mark': icon((s) => {
    s.part((p) => p.ball(8, 8, 7, 7, R.red));
    for (const [x, y] of [
      [1.5, 5],
      [14, 10],
      [5, 14.4],
      [11, 1.4],
    ] as const)
      s.part((p) => p.ball(x, y, 1.6, 1.6, R.red), false);
    s.ball(8, 8, 5, 5, [R.red[1], R.red[1], R.red[1], R.red[1], R.red[1]]);
    s.rect(4.5, 5, 7, 2, R.red[4]).rect(3.5, 5, 1, 1, R.red[4]).rect(7, 7, 2, 2, R.red[4]).rect(5, 9, 6, 1.5, R.red[4]);
  }),
  'knack-salt': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [4, 5],
          [12, 5],
          [14, 13],
          [12, 15],
          [4, 15],
          [2, 13],
        ],
        R.ice,
      ),
    );
    s.part((p) =>
      p.poly(
        [
          [3, 10],
          [13, 10],
          [13.4, 13],
          [12, 14.6],
          [4, 14.6],
          [2.6, 13],
        ],
        R.cream,
      ),
    );
    s.rect(4, 11.5, 1, 1, WHITE).rect(6, 13, 1, 1, R.cream[2]).rect(9, 11.5, 1, 1, R.cream[2]).rect(11, 13, 1, 1, WHITE);
    s.part((p) => p.ball(8, 4, 4.4, 3.2, R.iron));
    for (const [x, y] of [
      [6, 3],
      [8, 2],
      [10, 3],
      [8, 4],
    ] as const)
      s.rect(x - 0.5, y, 1, 0.5, INK);
  }),
};

/** Bags for the inventory: one for every corner of the world that hands one out. */
export const bags: Record<string, Surface> = {
  'bag-pouch': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [4, 5],
          [12, 5],
          [15, 11],
          [13, 15],
          [3, 15],
          [1, 11],
        ],
        R.copper,
      ),
    );
    s.part((p) =>
      p.poly(
        [
          [3, 1],
          [6, 2.5],
          [8, 1],
          [10, 2.5],
          [13, 1],
          [11, 5],
          [5, 5],
        ],
        R.copper,
      ),
    );
    s.part((p) => p.rect(4, 4.5, 8, 1.5, R.gold[3])).line(11.5, 5.5, 13.5, 9, R.gold[3], 0.5);
    s.part((p) => p.ball(8, 10.4, 2.6, 2.6, R.gold)).rect(7.5, 9, 1, 3, R.gold[1]);
  }),
  'bag-purse': icon((s) => {
    s.line(3, 6, 5, 1, R.gold[2], 1).line(12, 6, 10, 1, R.gold[3], 1).line(5, 1, 10, 1, R.gold[3], 1);
    s.part((p) => p.ball(8, 10, 6.8, 5.2, R.violet));
    s.part((p) => p.rect(2.5, 5.5, 11, 2, R.gold[3])).rect(3, 5.5, 10, 0.5, R.gold[4]);
    s.part((p) => p.ball(6.6, 5, 1.4, 1.4, R.gold)).part((p) => p.ball(9.4, 5, 1.4, 1.4, R.gold));
    s.part((p) => p.ball(8, 11, 2, 2, R.blue))
      .rect(7, 10.5, 0.5, 0.5, INK)
      .rect(8.5, 10.5, 0.5, 0.5, INK)
      .rect(7, 11.5, 0.5, 0.5, INK)
      .rect(8.5, 11.5, 0.5, 0.5, INK);
  }),
  'bag-haversack': icon((s) => {
    // The spade goes in first, so that only its handle looks out.
    s.part((p) => p.line(9.5, 8, 12, 2, R.wood[3], 1.5)).part((p) => p.line(10, 1, 14, 2.4, R.wood[3], 1.5));
    s.part((p) => p.box(1, 6, 13, 9, R.moss));
    s.part((p) =>
      p.poly(
        [
          [0.5, 5.5],
          [14.5, 5.5],
          [13.5, 11],
          [1.5, 11],
        ],
        R.moss,
      ),
    );
    for (const x of [3.5, 10]) s.part((p) => p.rect(x, 6, 1.5, 7, R.wood[2])).rect(x, 10.5, 1.5, 1.5, R.gold[3]);
  }),
  'bag-basket': icon((s) => {
    s.line(2, 8, 4, 2, R.wood[3], 1).line(4, 2, 11, 2, R.wood[4], 1).line(11, 2, 13.5, 8, R.wood[2], 1);
    s.part((p) => p.ball(5.4, 6.8, 2.4, 2.6, R.red)).part((p) => p.ball(10.4, 6.8, 2.4, 2.6, R.gold));
    s.rect(5, 4, 1, 0.5, R.gold[4]).rect(10, 4, 1, 0.5, R.wood[1]);
    s.part((p) =>
      p.poly(
        [
          [1, 8],
          [15, 8],
          [13, 15],
          [3, 15],
        ],
        R.copper,
      ),
    );
    for (let y = 9; y < 15; y += 2)
      for (let x = 2.5 + ((y - 9) % 4) / 2; x < 13; x += 2.5) s.rect(x, y, 1.5, 1, R.copper[4]).rect(x, y + 1, 1.5, 0.5, R.copper[1]);
    s.part((p) => p.rect(0.5, 7.5, 15, 1.5, R.wood[3])).rect(1, 7.5, 14, 0.5, R.wood[4]);
  }),
  'bag-rucksack': icon((s) => {
    s.part((p) => p.box(2.5, 0.5, 11, 3.5, R.blue))
      .rect(5, 0.5, 0.5, 3.5, R.blue[1])
      .rect(10.5, 0.5, 0.5, 3.5, R.blue[1]);
    s.part((p) => p.ball(8, 9, 6.6, 6.4, R.wood).rect(1.5, 9, 13, 6, R.wood[2]));
    s.part((p) => p.rect(2, 4, 12, 4, R.wood[3])).rect(2, 4, 12, 0.5, R.wood[4]);
    s.part((p) => p.rect(3, 9.5, 4, 4, R.red[2])).part((p) => p.rect(9, 9.5, 4, 4, R.leaf[2]));
    s.line(4, 11, 6, 12, R.gold[4], 0.5).line(6, 11, 4, 12, R.gold[4], 0.5).rect(10.5, 10.5, 1, 2, WHITE).rect(10, 11, 2, 1, WHITE);
    s.part((p) => p.rect(7, 6, 2, 3, R.gold[3])).rect(7.5, 7, 1, 0.5, INK);
  }),
};
