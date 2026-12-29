import { alpha, type Colour, INK, R, type Ramp, toneAt, WHITE } from '../palette.ts';
import { icon, type Surface, sprite } from '../surface.ts';
import { dents, grain, rock } from '../texture.ts';

const flat = (c: Colour): Ramp => [c, c, c, c, c];

const HEART = `
.kkk...kkk.
klllk.kmmmk
klwlmkmmmmk
kllmmmmmmdk
kmmmmmmmmdk
.kmmmmmmdk.
..kmmmmdk..
...kmmdk...
....kdk....
.....k.....`;
const heart = (full: 0 | 1 | 2): Surface =>
  sprite(
    11,
    10,
    (s) => {
      const live = { k: INK, l: R.red[3], w: WHITE, m: R.red[2], d: R.red[1] };
      const gone = { k: INK, l: R.night[2], w: R.night[2], m: R.night[1], d: R.night[1] };
      s.grid(0, 0, HEART, gone);
      if (full)
        s.grid(
          0,
          0,
          full === 2
            ? HEART
            : HEART.split('\n')
                .map((r) => r.slice(0, 6))
                .join('\n'),
          live,
        );
    },
    false,
  );

const chest = (open: boolean): Surface =>
  sprite(20, 18, (s) => {
    s.part((p) =>
      p
        .rect(1, 9, 18, 8, R.wood[2])
        .shade(R.wood, grain(true, 3))
        .rect(1, 9, 18, 1, R.wood[1])
        .rect(1, 16, 18, 1, R.wood[1])
        .rect(3, 9, 2, 8, R.gold[2])
        .rect(15, 9, 2, 8, R.gold[1]),
    );
    if (open) {
      s.part((p) => p.rect(1, 1, 18, 5, R.wood[1]).rect(1, 0, 18, 2, R.wood[3]).rect(3, 0, 2, 6, R.gold[2]).rect(15, 0, 2, 6, R.gold[1]));
      s.rect(2, 7, 16, 3, INK).rect(4, 8, 12, 2, R.gold[3]).rect(6, 7, 3, 1, R.gold[4]).rect(11, 7, 2, 1, R.gold[4]);
    } else {
      s.part((p) =>
        p
          .rect(1, 3, 18, 6, R.wood[2])
          .rect(1, 3, 18, 2, R.wood[3])
          .shade(R.wood, grain(true, 7))
          .rect(3, 3, 2, 6, R.gold[3])
          .rect(15, 3, 2, 6, R.gold[2]),
      );
      s.rect(8, 7, 4, 5, R.gold[3]).rect(8, 7, 4, 1, R.gold[4]).rect(9, 9, 2, 2, INK);
      s.detail(() => {
        s.rect(11.5, 8, 0.5, 4, R.gold[1]).rect(8, 11.5, 4, 0.5, R.gold[1]).rect(9.5, 10.5, 1, 1, INK);
        for (const x of [3.5, 15.5]) for (const y of [5, 11, 14]) s.rect(x, y, 1, 1, R.gold[1]).rect(x, y, 0.5, 0.5, R.gold[4]);
      });
    }
  });

const wisp = (phase: number): Surface =>
  sprite(
    20,
    18,
    (s) => {
      const up = phase === 0;
      s.fill((x, y) => {
        const d = Math.hypot(x + 0.5 - 10, y + 0.5 - 9);
        return d < 6 ? alpha(R.ice[3], 0.55) : d < 8 ? alpha(R.ice[2], 0.28) : undefined;
      });
      for (const side of [-1, 1])
        s.poly(
          [
            [10 + side, 9],
            [10 + side * 8, up ? 2 : 7],
            [10 + side * 7, up ? 9 : 13],
          ],
          alpha(WHITE, 0.85),
        );
      s.ball(10, 9, 3, 3.4, flat(WHITE)).ball(10, 9, 2, 2.4, flat(R.gold[4])).set(9, 8, INK).set(11, 8, INK);
    },
    false,
  );

const puff = (step: number): Surface =>
  icon((s) => {
    const r = [3, 5, 6.4][step] as number;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      s.ball(10 + Math.cos(a) * r, 10 + Math.sin(a) * r, 3.8 - step, 3.6 - step, [INK, R.cream[1], R.cream[2], R.cream[3], WHITE]);
    }
  }, 20);

const tuft = (blade: Ramp): Surface =>
  sprite(13, 11, (s) =>
    s.part((p) => {
      const leaf = (x: number, wide: number, tipX: number, tipY: number, c: Colour): void =>
        void p.poly(
          [
            [x, 10],
            [tipX, tipY],
            [x + wide, 10],
          ],
          c,
        );
      if (p.k > 1)
        for (const [x, wide, tx, ty, at] of [
          [3, 3, 1.5, 1.5, 1],
          [8, 3, 11.5, 2, 1],
          [5.5, 3, 7.5, 1.5, 1.5],
          [1, 3, 0, 4.5, 2],
          [10, 2.5, 13, 5, 1.5],
          [3.2, 3, 4.2, 0, 3],
          [6.5, 3, 9.5, 0.8, 2.5],
          [2, 2.4, 2.6, 5.5, 3.5],
          [8.6, 2.4, 10.6, 6, 3],
          [5.2, 2.6, 6.2, 5, 3.5],
        ] as const)
          leaf(x, wide, tx, ty, toneAt(blade, at));
      else
        p.poly(
          [
            [1, 10],
            [0, 3],
            [4, 7],
          ],
          blade[2],
        )
          .poly(
            [
              [3, 10],
              [4, 0],
              [7, 8],
            ],
            blade[3],
          )
          .poly(
            [
              [6, 10],
              [9, 1],
              [9, 8],
            ],
            blade[2],
          )
          .poly(
            [
              [8, 10],
              [13, 4],
              [12, 10],
            ],
            blade[1],
          );
    }),
  );

export const props: Record<string, Surface | Surface[]> = {
  heart: [heart(0), heart(1), heart(2)],
  chest: [chest(false), chest(true)],
  wisp: [wisp(0), wisp(1)],
  puff: [puff(0), puff(1), puff(2)],
  /** A coin small enough to be one of many. */
  pip: sprite(8, 9, (s) => s.ball(4, 4.5, 4, 4.5, R.gold).rect(3, 3, 2, 3, R.gold[1]).rect(3, 3, 1, 3, R.gold[4])),
  spark: sprite(
    13,
    13,
    (s) =>
      s
        .poly(
          [
            [6.5, 0],
            [8, 5],
            [13, 6.5],
            [8, 8],
            [6.5, 13],
            [5, 8],
            [0, 6.5],
            [5, 5],
          ],
          WHITE,
        )
        .ball(6.5, 6.5, 2.4, 2.4, flat(R.gold[4])),
    false,
  ),
  slash: sprite(
    26,
    26,
    (s) =>
      s.fill((x, y) => {
        const a = Math.hypot(x, y - 13);
        const t = Math.abs(Math.atan2(y - 13, x));
        return a > 17 && a < 23 - t * 2.4 && t < 1.15
          ? a > 21 - t * 2.4
            ? alpha(R.ice[3], 0.75)
            : a > 19
              ? WHITE
              : alpha(R.ice[3], 0.5)
          : undefined;
      }),
    false,
  ),
  // Grass to cut, in the colours of each kind of land.
  'tuft-meadow': tuft(R.leaf),
  'tuft-forest': tuft(R.moss),
  'tuft-hills': tuft(R.copper),
  'tuft-marsh': tuft(R.teal),
  'tuft-snow': tuft(R.ice),
  pot: sprite(13, 14, (s) => {
    s.part((p) =>
      p.ball(6.5, 8.5, 6, 5.5, R.copper).rect(3, 1, 7, 3, R.copper[2]).rect(3, 1, 7, 1, R.copper[4]).rect(4, 4, 5, 1, R.copper[1]),
    );
    s.shade(R.copper, dents(3));
    for (const x of [2, 5, 8])
      s.set(x, 8, R.cream[3])
        .set(x + 1, 7, R.cream[3])
        .set(x + 2, 8, R.cream[3]);
  }),
  // ---- Secrets, one look for each treasure that opens them
  'secret-bomb': sprite(20, 22, (s) => {
    s.part((p) => p.ball(10, 12, 9.5, 10, R.stone).shade(R.stone, rock(5)));
    s.line(10, 3, 8, 8, INK)
      .line(8, 8, 12, 12, INK)
      .line(12, 12, 9, 19, INK)
      .line(8, 8, 4, 10, INK)
      .line(12, 12, 16, 11, INK)
      .line(12, 12, 15, 17, INK)
      .line(9, 8, 13, 12, R.stone[4], 0.5)
      .detail((q) => q.rect(4, 19, 5, 1, R.moss[2]).rect(4.5, 18.5, 3, 0.5, R.moss[3]).rect(14, 19.5, 3, 0.5, R.moss[3]));
  }),
  'secret-bow': sprite(16, 24, (s) => {
    s.rect(7, 13, 3, 10, R.wood[2]).rect(9, 13, 1, 10, R.wood[1]).shade(R.wood, grain(false, 5));
    s.part((p) =>
      p
        .ball(8, 8, 7.5, 7.5, R.bone)
        .ball(8, 8, 5, 5, flat(R.red[2]))
        .ball(8, 8, 2.8, 2.8, flat(R.cream[4]))
        .ball(8, 8, 1.4, 1.4, flat(INK)),
    );
    // Somebody has practised.
    s.detail(() =>
      s.rect(4, 5, 0.5, 0.5, INK).rect(11, 10.5, 0.5, 0.5, INK).rect(6, 11.5, 0.5, 0.5, INK).line(2, 8, 3.5, 8.5, R.bone[1], 0.5),
    );
  }),
  'secret-lamp': sprite(24, 20, (s) => {
    s.part((p) =>
      p
        .line(1, 17, 9, 4, R.bark[2], 2)
        .line(9, 4, 20, 9, R.bark[2], 2)
        .line(5, 6, 20, 17, R.bark[1], 2)
        .line(3, 11, 21, 4, R.bark[2], 2)
        .line(12, 16, 17, 2, R.bark[1], 2)
        .shade(R.bark, (x, y) => (Math.sin((x + y) * 2.2) < -0.6 ? -0.8 : 0)),
    );
    for (const [x, y] of [
      [3, 8],
      [9, 2],
      [14, 7],
      [20, 6],
      [7, 13],
      [17, 13],
      [22, 11],
      [12, 12],
    ] as const)
      s.poly(
        [
          [x, y + 1],
          [x + 1.5, y - 2],
          [x + 3, y + 1],
        ],
        R.red[3],
      );
  }),
  'secret-grapnel': sprite(18, 24, (s) => {
    s.part((p) => p.rect(6, 7, 6, 16, R.wood[2]).rect(6, 7, 2, 16, R.wood[3]).rect(10, 7, 2, 16, R.wood[1]).shade(R.wood, grain(false, 9)));
    s.part((p) => p.rect(4, 4, 10, 4, R.iron[2]).rect(4, 4, 10, 1, R.iron[4]));
    s.part((p) => p.ball(9, 14, 4.4, 4.4, flat(R.gold[2])));
    s.ball(9, 14, 2.4, 2.4, flat(R.wood[1]));
  }),
  'secret-handbell': sprite(18, 24, (s) => {
    s.part((p) =>
      p
        .poly(
          [
            [2, 23],
            [1, 8],
            [6, 1],
            [13, 1],
            [17, 8],
            [16, 23],
          ],
          R.stone,
        )
        .shade(R.stone, rock(8)),
    );
    s.poly(
      [
        [7, 6],
        [11, 6],
        [13, 14],
        [5, 14],
      ],
      R.ice[3],
    )
      .rect(8, 15, 2, 2, R.ice[3])
      .rect(6, 18, 6, 1, R.stone[1])
      .rect(5, 20, 8, 1, R.stone[1]);
  }),
  // ---- Work places
  anvil: sprite(22, 16, (s) =>
    s.part((p) =>
      p
        .poly(
          [
            [0, 3],
            [6, 2],
            [21, 2],
            [21, 7],
            [14, 8],
            [15, 12],
            [18, 15],
            [5, 15],
            [8, 12],
            [8, 8],
          ],
          R.iron,
        )
        .rect(6, 2, 15, 1, R.iron[4])
        .shade(R.iron, dents(3)),
    ),
  ),
  hearth: sprite(26, 22, (s) => {
    s.part((p) => p.rect(2, 16, 21, 3, R.bark[2]).rect(5, 18, 16, 3, R.bark[1]).shade(R.bark, grain(true, 4)));
    s.part((p) =>
      p
        .poly(
          [
            [6, 17],
            [8, 9],
            [11, 12],
            [13, 5],
            [16, 12],
            [19, 9],
            [20, 17],
          ],
          R.copper[2],
        )
        .poly(
          [
            [9, 17],
            [11, 13],
            [13, 10],
            [16, 14],
            [17, 17],
          ],
          R.gold[3],
        )
        .shade([R.copper, R.gold], (x, y) => Math.sin(x * 1.2 + Math.sin(y * 0.8) * 1.5) * 0.55),
    );
    s.detail(() =>
      s
        .poly(
          [
            [11.5, 17],
            [13, 13],
            [14.5, 17],
          ],
          R.gold[4],
        )
        .rect(8, 7, 0.5, 0.5, R.gold[4])
        .rect(17, 4.5, 0.5, 0.5, R.gold[4])
        .rect(4, 17, 2, 0.5, R.copper[3])
        .rect(16, 18.5, 2, 0.5, R.copper[3]),
    );
  }),
  cauldron: sprite(22, 20, (s) => {
    s.part((p) =>
      p
        .ball(11, 11, 9, 7.5, R.slate)
        .shade(R.slate, dents(7))
        .rect(2, 4, 18, 3, R.slate[2])
        .rect(2, 4, 18, 1, R.slate[4])
        .rect(5, 17, 2, 3, R.slate[1])
        .rect(15, 17, 2, 3, R.slate[1]),
    );
    s.rect(4, 5, 14, 2, R.copper[2]).rect(7, 5, 3, 1, R.copper[4]).rect(12, 6, 2, 1, R.leaf[3]);
    s.detail(() =>
      s
        .rect(4, 5, 14, 0.5, R.copper[1])
        .ball(14.5, 5.8, 0.9, 0.7, R.copper)
        .ball(6, 6.2, 0.7, 0.5, R.copper)
        .rect(10, 6.5, 2, 0.5, R.copper[3]),
    );
  }),
  lanternfloat: sprite(10, 13, (s) =>
    s.part((p) => p.ball(5, 5.5, 4.6, 5.4, R.copper).ball(5, 7, 2.6, 3.4, flat(R.gold[4])).rect(3, 11, 4, 1, R.wood[1])),
  ),
};

/** Small signs for the interface. Each one shows the thing it stands for. */
export const signs: Record<string, Surface> = {
  coin: icon((s) => {
    s.part((p) => p.ball(8, 8, 6.4, 6.6, R.gold).ball(8, 8, 4.4, 4.6, flat(R.gold[2])));
    s.poly(
      [
        [8, 4.4],
        [10.4, 10],
        [5.6, 10],
      ],
      R.gold[4],
    )
      .rect(5, 10, 6, 1, R.gold[4])
      .rect(7, 11, 2, 1, R.gold[4]);
  }),
  'skill-sword': icon((s) =>
    s
      .part((p) => p.line(13, 1, 6, 8, R.iron[3], 2).line(13, 1, 6, 8, R.iron[4]))
      .line(3, 7, 8, 12, R.gold[3])
      .line(4, 11, 2, 13, R.wood[3]),
  ),
  'skill-guard': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [2, 2],
          [8, 1],
          [14, 2],
          [14, 8],
          [8, 15],
          [2, 8],
        ],
        R.blue,
      ),
    );
    s.rect(7, 4, 2, 7, R.cream[3]).rect(5, 6, 6, 2, R.cream[3]);
  }),
  'skill-vigor': icon((s) => s.grid(2, 3, HEART, { k: INK, l: R.red[3], w: WHITE, m: R.red[2], d: R.red[1] })),
  'skill-wood': icon((s) => {
    s.line(10, 4, 3, 13, R.wood[3]).line(11, 4, 4, 13, R.wood[2]);
    s.part((p) =>
      p
        .poly(
          [
            [7, 2],
            [11, 0],
            [15, 6],
            [14, 10],
            [10, 6],
          ],
          R.iron,
        )
        .line(14, 5, 13, 9, R.iron[4]),
    );
  }),
  'skill-mine': icon((s) => {
    s.line(9, 6, 2, 13, R.wood[3]).line(10, 6, 3, 13, R.wood[2]);
    s.part((p) =>
      p.line(3, 3, 8, 3, R.iron[3], 2).line(8, 3, 12, 7, R.iron[2], 2).line(12, 7, 12, 12, R.iron[2], 2).rect(3, 3, 5, 1, R.iron[4]),
    );
  }),
  'skill-fish': icon((s) => {
    s.line(1, 14, 11, 1, R.wood[3])
      .line(2, 14, 12, 1, R.wood[2])
      .line(12, 2, 12, 9, R.cream[3])
      .rect(11, 9, 3, 3, R.red[2])
      .rect(11, 9, 3, 1, WHITE)
      .line(12, 12, 12, 13, R.iron[4])
      .line(10, 14, 12, 14, R.iron[4])
      .rect(3, 9, 3, 3, R.iron[2]);
  }),
  'skill-smith': icon((s) =>
    s
      .poly(
        [
          [0, 5],
          [5, 4],
          [15, 4],
          [15, 8],
          [10, 9],
          [11, 12],
          [13, 14],
          [3, 14],
          [6, 12],
          [6, 9],
        ],
        R.iron,
      )
      .rect(5, 4, 10, 1, R.iron[4])
      .set(8, 1, R.gold[4])
      .set(11, 2, R.copper[3])
      .set(5, 2, R.copper[3]),
  ),
  'skill-cook': icon((s) => {
    s.part((p) => p.ball(8, 9, 6.6, 5.6, R.slate).rect(1, 5, 14, 2, R.slate[3]));
    s.rect(3, 5, 10, 1, R.copper[3])
      .line(5, 1, 5, 3, R.cream[3])
      .line(8, 0, 8, 2, R.cream[3])
      .line(11, 1, 11, 3, R.cream[3])
      .rect(4, 14, 2, 1, R.slate[1])
      .rect(10, 14, 2, 1, R.slate[1]);
  }),
  map: icon((s) => {
    s.part((p) =>
      p
        .poly(
          [
            [1, 3],
            [5, 2],
            [10, 4],
            [15, 2],
            [15, 13],
            [10, 15],
            [5, 12],
            [1, 14],
          ],
          R.cream[3],
        )
        .poly(
          [
            [5, 2],
            [10, 4],
            [10, 15],
            [5, 12],
          ],
          R.cream[2],
        ),
    );
    s.line(3, 11, 5, 9, R.red[2]).line(7, 9, 9, 8, R.red[2]).line(11, 6, 13, 8, R.red[2]).line(13, 6, 11, 8, R.red[2]);
  }),
  satchel: icon((s) => {
    s.line(3, 6, 5, 1, R.wood[2]).line(12, 6, 10, 1, R.wood[2]).line(5, 1, 10, 1, R.wood[3]);
    s.part((p) => p.rect(1, 6, 14, 9, R.wood[2]).rect(1, 14, 14, 1, R.wood[1]));
    s.part((p) =>
      p
        .poly(
          [
            [1, 5],
            [15, 5],
            [14, 11],
            [2, 11],
          ],
          R.wood[3],
        )
        .rect(2, 5, 12, 1, R.wood[4]),
    )
      .rect(7, 9, 3, 4, R.gold[3])
      .rect(8, 11, 1, 1, INK);
  }),
  tools: icon((s) => {
    s.line(2, 2, 12, 13, R.wood[3]).line(3, 2, 13, 13, R.wood[1]);
    s.part((p) =>
      p.poly(
        [
          [1, 4],
          [4, 0],
          [8, 3],
          [4, 8],
        ],
        R.iron,
      ),
    );
    s.line(13, 2, 3, 13, R.wood[4]).line(12, 2, 2, 13, R.wood[2]);
    s.part((p) => p.line(8, 1, 12, 2, R.copper[3], 2).line(12, 2, 14, 7, R.copper[2], 2));
  }),
  house: icon((s) => {
    s.part((p) => p.rect(3, 8, 10, 7, R.cream[2]).rect(11, 8, 2, 7, R.cream[1]));
    s.part((p) =>
      p
        .poly(
          [
            [0, 9],
            [8, 1],
            [16, 9],
          ],
          R.red,
        )
        .line(7, 2, 1, 8, R.red[3]),
    )
      .rect(6, 10, 4, 5, R.wood[1])
      .set(9, 12, R.gold[3]);
  }),
  book: icon((s) => {
    s.part((p) =>
      p
        .rect(2, 1, 12, 13, R.violet[2])
        .rect(2, 1, 2, 13, R.violet[1])
        .rect(4, 12, 10, 2, R.cream[3])
        .rect(4, 13, 10, 1, R.cream[1])
        .rect(2, 14, 12, 1, R.violet[1]),
    );
    s.poly(
      [
        [9, 3],
        [10.2, 6],
        [13, 6],
        [10.8, 8],
        [11.6, 11],
        [9, 9.4],
        [6.4, 11],
        [7.2, 8],
        [5, 6],
        [7.8, 6],
      ],
      R.gold[3],
    );
  }),
  cog: icon((s) => {
    s.part((p) => {
      for (let i = 0; i < 8; i++)
        p.rect(Math.round(6.5 + Math.cos((i * Math.PI) / 4) * 5.4), Math.round(6.5 + Math.sin((i * Math.PI) / 4) * 5.4), 3, 3, R.iron[2]);
      p.ball(8, 8, 5.4, 5.4, R.iron);
    });
    s.ball(8, 8, 2.2, 2.2, flat(INK));
  }),
  lantern: icon((s) =>
    s
      .part((p) =>
        p.ball(8, 7, 6, 6, R.copper).ball(8, 8, 3.6, 4, flat(R.gold[4])).rect(6, 0, 4, 1, R.wood[2]).rect(6, 13, 4, 1, R.wood[2]),
      )
      .rect(7, 14, 2, 2, R.red[2]),
  ),
  bell: icon((s) => {
    s.part((p) =>
      p
        .ball(8, 2, 2, 1.8, R.gold)
        .poly(
          [
            [5, 3],
            [11, 3],
            [12, 9],
            [15, 13],
            [1, 13],
            [4, 9],
          ],
          R.gold,
        )
        .rect(1, 12, 14, 1, R.gold[1]),
    );
    s.rect(7, 14, 2, 1, R.gold[1]).line(6, 5, 5, 9, R.gold[4]);
  }),
  key: icon((s) => {
    s.part((p) =>
      p
        .ball(4.5, 8, 4, 4, R.gold)
        .rect(8, 7, 7, 2, R.gold[2])
        .rect(8, 7, 7, 1, R.gold[4])
        .rect(11, 9, 2, 3, R.gold[2])
        .rect(14, 9, 1, 2, R.gold[2]),
    );
    s.ball(4.5, 8, 1.5, 1.5, flat(INK));
  }),
  scroll: icon((s) => {
    s.part((p) => p.rect(3, 2, 10, 12, R.cream[3]).rect(11, 2, 2, 12, R.cream[2]));
    s.part((p) => p.rect(1, 1, 14, 2, R.cream[2]).rect(1, 1, 14, 1, R.cream[4])).part((p) =>
      p.rect(1, 13, 14, 2, R.cream[2]).rect(1, 13, 14, 1, R.cream[4]),
    );
    s.rect(5, 5, 6, 1, R.wood[2]).rect(5, 7, 5, 1, R.wood[2]).rect(5, 9, 6, 1, R.wood[2]).rect(8, 10, 3, 3, R.red[2]);
  }),
  lock: icon((s) => {
    s.part((p) =>
      p
        .line(5, 7, 5, 3, R.iron[3], 1)
        .line(5, 3, 7, 1, R.iron[3])
        .line(7, 1, 9, 1, R.iron[4])
        .line(9, 1, 11, 3, R.iron[2])
        .line(11, 3, 11, 7, R.iron[2]),
    );
    s.part((p) => p.box(2, 7, 12, 8, R.gold)).rect(7, 9, 2, 4, INK);
  }),
  bottle: icon((s) => {
    s.part((p) => p.ball(8, 10, 5.4, 5, [INK, R.ice[1], R.ice[2], R.ice[3], WHITE]).rect(6, 3, 4, 4, R.ice[2]).rect(6, 1, 4, 2, R.wood[3]));
    s.ball(8, 10.5, 2.4, 2.4, flat(R.gold[4])).line(4, 9, 4, 11, WHITE);
  }),
  piece: icon((s) => {
    s.grid(2, 3, HEART, { k: INK, l: R.night[2], w: R.night[2], m: R.night[1], d: R.night[1] });
    s.grid(
      2,
      3,
      HEART.split('\n')
        .slice(0, 6)
        .map((r) => r.slice(0, 6))
        .join('\n'),
      { k: INK, l: R.red[3], w: WHITE, m: R.red[2], d: R.red[1] },
    );
  }),
  star: icon((s) =>
    s.poly(
      [
        [8, 0.5],
        [10.4, 5.6],
        [16, 6],
        [11.6, 9.6],
        [13, 15.4],
        [8, 12.2],
        [3, 15.4],
        [4.4, 9.6],
        [0, 6],
        [5.6, 5.6],
      ],
      R.gold,
    ),
  ),
  paw: icon((s) => {
    s.part((p) => p.ball(8, 11, 4.4, 3.8, R.pink));
    for (const [x, y] of [
      [2.6, 7],
      [6, 3.4],
      [10.2, 3.4],
      [13.4, 7],
    ] as const)
      s.part((p) => p.ball(x, y, 1.9, 2.3, R.pink));
  }),
  question: icon((s) =>
    s.grid(
      4,
      2,
      `
.aaaaa..
aabbbaa.
aab..baa
.bb..baa
....baa.
...baa..
...aa...
...bb...
........
...aa...
...bb...`,
      { a: R.gold[3], b: R.gold[2] },
    ),
  ),
};
