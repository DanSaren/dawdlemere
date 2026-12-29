import { type Colour, INK, mix, R, type Ramp, WHITE } from '../palette.ts';
import { icon, type Surface, sprite } from '../surface.ts';

const flat = (c: Colour): Ramp => [c, c, c, c, c];
const HIDES: readonly Ramp[] = [R.cream, R.wood, R.pink, R.bark, R.stone, R.slate, R.teal, R.moss, R.ice, R.night];
const RUNES: readonly Ramp[] = [R.leaf, R.blue, R.violet, R.moss, R.copper, R.red, R.teal, R.moon, R.ice, R.star];
const LIQUIDS: readonly Ramp[] = [R.leaf, R.gold, R.violet, R.copper, R.autumn, R.mint, R.night, R.teal, R.ice, R.pink];
type Draw = (s: Surface) => void;

// ---- Crops, in the order of the tiers

const CROPS: readonly Draw[] = [
  // Clover
  (s) => {
    s.line(8, 9, 7, 15, R.leaf[2]).line(9, 9, 8, 15, R.leaf[1]);
    s.part((p) => p.ball(8, 4, 3.4, 3.4, R.leaf).ball(4, 8, 3.4, 3.4, R.leaf).ball(12, 8, 3.4, 3.4, R.leaf));
    s.line(6, 4, 9, 3, R.leaf[4]).line(3, 8, 5, 7, R.leaf[4]).line(11, 8, 13, 7, R.leaf[4]);
  },
  // Barley
  (s) => {
    for (const [x, lean] of [
      [5, -2],
      [8, 0],
      [11, 2],
    ] as const) {
      s.line(8, 15, x, 8, R.moss[3]);
      s.part((p) => p.ball(x + lean / 2, 5, 1.7, 4, R.gold));
      s.line(x, 2, x + lean, 0, R.gold[4]);
    }
  },
  // Turnip
  (s) => {
    s.line(8, 6, 4, 1, R.leaf[2], 2).line(8, 6, 8, 0, R.leaf[3], 2).line(8, 6, 12, 1, R.leaf[2], 2);
    s.part((p) =>
      p
        .ball(8, 9.5, 5.6, 4.8, R.cream)
        .poly(
          [
            [6, 13],
            [10, 13],
            [8, 16],
          ],
          R.cream[2],
        )
        .fill((x, y) => (y < 9 && p.get(x, y) ? mix(p.get(x, y), R.violet[2], 0.6) : undefined)),
    );
  },
  // Wheat
  (s) => {
    for (const x of [4, 8, 12]) {
      s.line(x, 15, x, 8, R.gold[1]);
      s.part((p) => {
        for (let y = 1; y < 9; y += 2)
          p.rect(x - 1, y, 3, 2, R.gold[2])
            .set(x - 1, y, R.gold[4])
            .set(x + 1, y + 1, R.gold[1]);
      });
    }
    s.rect(3, 11, 11, 2, R.red[2]).rect(3, 11, 11, 1, R.red[3]);
  },
  // Pumpkin
  (s) => {
    s.part((p) => p.ball(4.5, 9.5, 3.8, 4.8, R.copper).ball(11.5, 9.5, 3.8, 4.8, R.copper, -0.12).ball(8, 9.5, 4, 5.2, R.copper, 0.08));
    s.line(6, 6, 6, 13, R.copper[1]).line(10, 6, 10, 13, R.copper[1]);
    s.line(8, 4, 9, 1, R.leaf[2], 2).rect(3, 3, 4, 2, R.leaf[3]);
  },
  // Dill
  (s) => {
    s.line(8, 15, 8, 5, R.mint[2]);
    for (const [x, y] of [
      [3, 5],
      [6, 2],
      [10, 2],
      [13, 5],
    ] as const) {
      s.line(8, 7, x, y, R.mint[2]);
      s.rect(x - 1, y - 1, 3, 2, R.gold[3]).set(x, y - 2, R.gold[4]);
    }
    s.line(8, 11, 4, 9, R.mint[3]).line(8, 12, 12, 10, R.mint[3]);
  },
  // Hops
  (s) => {
    s.line(8, 0, 8, 5, R.leaf[1]).rect(9, 1, 4, 2, R.leaf[2]);
    s.part((p) => {
      p.ball(8, 9.5, 4.6, 6, R.mint);
      for (let y = 5; y < 15; y += 3)
        for (let x = 4; x < 13; x += 3) p.set(x + (y % 2), y, R.mint[1]).set(x + (y % 2) + 1, y + 1, R.mint[1]);
    });
  },
  // Thyme
  (s) => {
    for (const [x, top] of [
      [4, 4],
      [8, 1],
      [12, 5],
    ] as const) {
      s.line(8, 15, x, top, R.bark[3]);
      for (let y = top; y < 12; y += 3) s.rect(x - 2, y, 2, 1, R.pine[4]).rect(x + 1, y + 1, 2, 1, R.pine[3]);
      s.rect(x - 1, top - 1, 3, 2, R.violet[3]);
    }
  },
  // Moonflower
  (s) => {
    s.line(8, 9, 7, 15, R.pine[2]).rect(4, 12, 3, 2, R.pine[3]);
    s.part((p) => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        p.ball(8 + Math.cos(a) * 3.6, 6 + Math.sin(a) * 3.6, 2.7, 2.7, R.ice);
      }
    });
    s.ball(8, 6, 1.7, 1.7, flat(R.gold[4]));
  },
  // Bellflower
  (s) => {
    s.line(4, 15, 6, 2, R.leaf[2]).line(6, 2, 11, 1, R.leaf[2]).rect(3, 11, 4, 2, R.leaf[3]);
    for (const [x, y] of [
      [11, 2],
      [7, 6],
    ] as const)
      s.part((p) =>
        p
          .poly(
            [
              [x, y],
              [x + 2, y],
              [x + 3, y + 4],
              [x + 5, y + 7],
              [x - 3, y + 7],
              [x - 1, y + 4],
            ],
            R.violet,
          )
          .rect(x, y + 7, 2, 1, R.gold[3]),
      );
  },
];

const stuffs = (): Record<string, Surface> => {
  const out: Record<string, Surface> = {};
  HIDES.forEach((h, i) => {
    out[`hide-${i + 1}`] = icon((s) => {
      s.part((p) =>
        p
          .poly(
            [
              [3, 1],
              [6, 3],
              [10, 3],
              [13, 1],
              [15, 4],
              [12, 7],
              [13, 11],
              [15, 13],
              [11, 15],
              [8, 13],
              [5, 15],
              [1, 13],
              [3, 11],
              [4, 7],
              [1, 4],
            ],
            h,
          )
          .line(8, 5, 8, 11, h[3])
          .set(6, 6, h[1])
          .set(10, 8, h[1])
          .set(6, 10, h[1]),
      );
      if (i % 2) s.rect(5, 7, 2, 1, h[4]).rect(9, 10, 2, 1, h[4]);
    });
  });
  const MARKS = [
    '..#..|.###.|#.#.#|..#..|..#..',
    '#...#|.#.#.|..#..|..#..|..#..',
    '#####|#...#|#.#.#|#...#|#####',
    '..#..|..#..|.###.|#.#.#|#...#',
    '#..#.|#..#.|####.|#..#.|#..##',
  ];
  RUNES.forEach((r, i) => {
    out[`rune-${i + 1}`] = icon((s) => {
      s.part((p) =>
        p.poly(
          [
            [4, 1],
            [11, 1],
            [14, 6],
            [13, 13],
            [9, 15],
            [4, 14],
            [2, 9],
          ],
          i > 4 ? R.slate : R.stone,
        ),
      );
      (MARKS[i % 5] as string).split('|').forEach((row, y) => [...row].forEach((c, x) => c === '#' && s.set(5 + x, 5 + y, r[3])));
      s.set(7, 5, r[4]).set(5 + (i % 3), 4, r[4]);
    });
  });
  CROPS.forEach((draw, i) => (out[`crop-${i + 1}`] = icon(draw)));
  LIQUIDS.forEach((l, i) => {
    out[`potion-${i + 1}`] = icon((s) => {
      const wide = i % 3 === 0 ? 5.4 : i % 3 === 1 ? 4.2 : 4.8;
      s.part((p) => {
        p.rect(6, 2, 4, 5, R.ice[2]).rect(6, 2, 1, 5, R.ice[4]);
        if (i % 3 === 1) p.box(3, 6, 10, 9, R.ice).rect(4, 9, 8, 5, l[2]).rect(4, 9, 8, 1, l[4]).rect(4, 10, 2, 3, l[3]);
        else
          p.ball(8, 10, wide, 5, R.ice).fill((x, y) => {
            const inside = Math.hypot((x + 0.5 - 8) / (wide - 1), (y + 0.5 - 10) / 4) < 1;
            return inside && y >= 8 ? (y === 8 ? l[4] : x < 7 ? l[3] : y > 12 ? l[1] : l[2]) : undefined;
          });
      });
      s.rect(6, 0, 4, 2, R.wood[3]).rect(6, 1, 4, 1, R.wood[1]).set(5, 9, WHITE).set(5, 10, WHITE);
    });
  });
  return out;
};

// ---- What a patch looks like while something grows on it

const growing: Record<string, Surface> = {
  soil: sprite(34, 20, (s) => {
    s.part((p) => {
      p.rect(0, 3, 34, 15, R.wood[1]).rect(1, 2, 32, 17, R.wood[1]);
      for (let y = 4; y < 18; y += 5) p.rect(2, y, 30, 1, R.wood[2]).rect(2, y + 2, 30, 1, R.wood[0]);
    });
  }),
  'grow-1': sprite(7, 6, (s) => s.line(3, 5, 3, 2, R.leaf[2]).rect(1, 1, 2, 1, R.leaf[3]).rect(4, 0, 2, 1, R.leaf[3])),
  'grow-2': sprite(11, 11, (s) =>
    s.part((p) =>
      p
        .line(5, 10, 5, 3, R.leaf[2])
        .line(5, 7, 1, 3, R.leaf[3])
        .line(5, 8, 9, 4, R.leaf[2])
        .line(5, 4, 7, 0, R.leaf[3])
        .line(5, 5, 3, 1, R.leaf[3]),
    ),
  ),
  sack: sprite(12, 13, (s) => s.part((p) => p.ball(6, 8, 5.5, 5, R.cream).rect(4, 1, 4, 3, R.cream[1]).rect(3, 3, 6, 1, R.red[2]))),
};

// ---- Magic: spells, enchantments and the stone the runes come from

const glow =
  (r: Ramp): Draw =>
  (s) => {
    s.part((p) => p.ball(8, 8, 7, 7, R.night));
    s.fill((x, y) => (Math.hypot(x + 0.5 - 8, y + 0.5 - 8) > 6 && s.get(x, y) ? r[2] : undefined));
  };
const enchants: Record<string, [Ramp, Draw]> = {
  'ench-edge': [
    R.iron,
    (s) => s.line(11, 3, 5, 9, R.iron[4]).line(12, 4, 6, 10, R.iron[2]).line(4, 8, 7, 11, R.gold[3]).set(4, 11, R.gold[3]),
  ],
  'ench-ward': [
    R.blue,
    (s) =>
      s.poly(
        [
          [4, 4],
          [12, 4],
          [12, 8],
          [8, 13],
          [4, 8],
        ],
        R.blue,
      ),
  ],
  'ench-haste': [
    R.leaf,
    (s) =>
      s
        .poly(
          [
            [3, 8],
            [8, 3],
            [8, 13],
          ],
          R.leaf[3],
        )
        .poly(
          [
            [8, 8],
            [13, 3],
            [13, 13],
          ],
          R.leaf[4],
        ),
  ],
  'ench-vital': [R.red, (s) => s.rect(7, 4, 2, 8, R.red[3]).rect(4, 7, 8, 2, R.red[3]).set(7, 4, R.red[4])],
  'ench-flame': [
    R.copper,
    (s) =>
      s
        .ball(8, 10, 3, 3, R.copper)
        .poly(
          [
            [5, 9],
            [8, 2],
            [11, 9],
          ],
          R.copper[3],
        )
        .ball(8, 10.5, 1.5, 1.8, flat(R.gold[4])),
  ],
  'ench-luck': [R.leaf, (s) => s.ball(6, 6, 2, 2, R.leaf).ball(10, 6, 2, 2, R.leaf).ball(6, 10, 2, 2, R.leaf).ball(10, 10, 2, 2, R.leaf)],
  'ench-deft': [
    R.gold,
    (s) =>
      s
        .ball(8, 8, 3.6, 3.6, R.gold)
        .ball(8, 8, 1.4, 1.4, flat(INK))
        .rect(7, 3, 2, 2, R.gold[3])
        .rect(7, 11, 2, 2, R.gold[1])
        .rect(3, 7, 2, 2, R.gold[3])
        .rect(11, 7, 2, 2, R.gold[1]),
  ],
  'ench-thorn': [
    R.moss,
    (s) => s.line(4, 12, 12, 4, R.moss[3]).line(6, 10, 5, 6, R.moss[4]).line(8, 8, 12, 9, R.moss[4]).line(10, 6, 8, 3, R.moss[4]),
  ],
  'ench-frost': [R.ice, (s) => s.line(8, 3, 8, 12, R.ice[3]).line(4, 5, 12, 10, R.ice[3]).line(12, 5, 4, 10, R.ice[3]).set(8, 8, WHITE)],
  'ench-mind': [R.violet, (s) => s.ball(8, 8, 4.4, 2.8, R.cream).ball(8, 8, 1.8, 2, flat(R.violet[2])).set(7, 7, WHITE)],
  'ench-arcane': [
    R.violet,
    (s) =>
      s.poly(
        [
          [8, 2],
          [9.5, 6.5],
          [14, 8],
          [9.5, 9.5],
          [8, 14],
          [6.5, 9.5],
          [2, 8],
          [6.5, 6.5],
        ],
        R.violet[4],
      ),
  ],
  'ench-thirst': [
    R.red,
    (s) =>
      s
        .ball(8, 10, 3, 3, R.red)
        .poly(
          [
            [5.4, 9],
            [8, 3],
            [10.6, 9],
          ],
          R.red[2],
        )
        .set(7, 9, R.red[4]),
  ],
  'ench-storm': [
    R.gold,
    (s) =>
      s.poly(
        [
          [9, 2],
          [4, 9],
          [7, 9],
          [6, 14],
          [12, 6],
          [8, 6],
        ],
        R.gold[4],
      ),
  ],
};
const magic: Record<string, Surface> = {
  ...Object.fromEntries(
    Object.entries(enchants).map(([name, [ramp, draw]]) => [
      name,
      icon((s) => {
        glow(ramp)(s);
        draw(s);
      }),
    ]),
  ),
  'spell-ember': icon((s) => {
    s.part((p) =>
      p.ball(7, 10, 5, 5, R.red).poly(
        [
          [2, 10],
          [5, 3],
          [7, 6],
          [11, 0],
          [12, 10],
        ],
        R.red[2],
      ),
    );
    s.ball(7, 11, 3.4, 3.4, flat(R.copper[3])).ball(7, 12, 1.8, 2, flat(R.gold[4]));
  }),
  'spell-mend': icon((s) => {
    s.part((p) => p.ball(8, 8, 6.5, 6.5, R.leaf));
    s.rect(7, 4, 2, 8, WHITE).rect(4, 7, 8, 2, WHITE).set(2, 2, R.gold[4]).set(13, 3, R.gold[4]).set(13, 13, R.gold[4]);
  }),
  'spell-star': icon((s) => {
    s.line(15, 0, 9, 6, R.violet[3], 2).line(12, 0, 8, 4, R.violet[2]).line(15, 4, 11, 7, R.violet[2]);
    s.part((p) =>
      p.poly(
        [
          [6, 4],
          [7.6, 8],
          [12, 9],
          [8.4, 11],
          [8, 15.4],
          [5, 12],
          [0.6, 13],
          [3, 9.4],
          [1, 5.6],
          [4.8, 7],
        ],
        R.gold,
      ),
    );
  }),
  runestone: sprite(22, 32, (s) => {
    s.part((p) => {
      p.poly(
        [
          [5, 4],
          [12, 0],
          [18, 5],
          [20, 28],
          [18, 31],
          [3, 31],
          [2, 27],
        ],
        R.slate,
      )
        .line(5, 5, 11, 1, R.slate[4])
        .line(4, 24, 9, 27, R.slate[1])
        .rect(3, 28, 7, 2, R.moss[2])
        .rect(4, 27, 3, 1, R.moss[3]);
    });
    '..#..|.###.|#.#.#|..#..|#####|..#..|.#.#.|#...#|..#..|.###.'
      .split('|')
      .forEach((row, y) => [...row].forEach((c, x) => c === '#' && s.rect(6 + x * 2, 6 + y * 2, 2, 2, y < 3 ? R.ice[3] : R.teal[3])));
  }),
};

// ---- Trinkets

const trinkets: Record<string, Draw> = {
  sock: (s) =>
    void s.part((p) =>
      p
        .rect(5, 1, 5, 9, R.red[2])
        .rect(5, 1, 5, 2, R.cream[3])
        .rect(5, 5, 5, 1, R.cream[3])
        .ball(9, 11.5, 4.4, 3, R.red)
        .rect(5, 9, 2, 3, R.red[2]),
    ),
  button: (s) => {
    s.part((p) => p.ball(8, 8, 6, 6, R.blue).ball(8, 8, 4, 4, flat(R.blue[2])));
    for (const [x, y] of [
      [6, 6],
      [9, 6],
      [6, 9],
      [9, 9],
    ] as const)
      s.rect(x, y, 1, 1, INK);
  },
  spoon: (s) => {
    s.line(8, 8, 9, 11, R.iron[2], 2).line(9, 11, 5, 14, R.iron[2], 2).line(8, 8, 9, 11, R.iron[4]);
    s.part((p) => p.ball(7, 4.5, 3.4, 4, R.iron));
  },
  letter: (s) =>
    void s
      .part((p) => p.box(1, 4, 14, 10, R.cream))
      .line(2, 5, 8, 10, R.cream[1])
      .line(13, 5, 8, 10, R.cream[1])
      .rect(7, 9, 3, 3, R.red[2])
      .set(7, 9, R.red[3]),
  whistle: (s) =>
    void s
      .part((p) => p.ball(6, 9, 5, 4.5, R.copper).rect(8, 5, 7, 4, R.copper[2]).rect(8, 5, 7, 1, R.copper[4]))
      .ball(6, 9, 1.5, 1.5, flat(INK))
      .rect(10, 5, 2, 2, INK),
  conker: (s) =>
    void s
      .line(8, 0, 9, 4, R.cream[3])
      .part((p) => p.ball(8, 9.5, 5.5, 5.5, R.hair).ball(8, 6, 3, 1.8, flat(R.cream[2])))
      .set(5, 8, R.hair[4]),
  jam: (s) =>
    void s
      .part((p) => p.rect(3, 4, 10, 11, R.pink[1]).rect(3, 4, 2, 11, R.pink[2]).rect(3, 1, 10, 3, R.red[2]).rect(3, 1, 10, 1, R.red[4]))
      .rect(4, 8, 8, 4, R.cream[3])
      .rect(5, 10, 5, 1, INK),
  acorn: (s) =>
    void s
      .part((p) => p.ball(8, 10, 4.5, 5, R.wood))
      .part((p) => p.ball(8, 6, 5.5, 3, R.bark).rect(7, 1, 2, 3, R.bark[3]))
      .set(6, 10, INK)
      .set(9, 10, INK)
      .rect(7, 12, 2, 1, INK),
  spool: (s) => {
    s.part((p) => p.rect(3, 1, 10, 3, R.wood[3]).rect(3, 12, 10, 3, R.wood[2]));
    s.part((p) => p.rect(4, 4, 8, 8, R.violet[2]).rect(4, 4, 2, 8, R.violet[3]));
    for (let y = 5; y < 12; y += 2) s.rect(4, y, 8, 1, R.violet[1]);
    s.line(12, 10, 15, 14, R.violet[3]);
  },
  mask: (s) => {
    s.part((p) =>
      p.poly(
        [
          [1, 1],
          [6, 4],
          [10, 4],
          [15, 1],
          [14, 9],
          [8, 15],
          [2, 9],
        ],
        R.copper,
      ),
    );
    s.poly(
      [
        [4, 9],
        [12, 9],
        [8, 14],
      ],
      R.cream[3],
    )
      .rect(4, 7, 2, 1, INK)
      .rect(10, 7, 2, 1, INK)
      .rect(7, 13, 2, 1, INK);
  },
  mirror: (s) =>
    void s
      .line(8, 10, 8, 15, R.gold[2], 2)
      .part((p) => p.ball(8.5, 5.5, 5.4, 5.4, R.gold))
      .ball(8.5, 5.5, 3.8, 3.8, R.ice)
      .line(7, 4, 9, 2, WHITE),
  feather: (s) =>
    void s
      .part((p) =>
        p.poly(
          [
            [2, 14],
            [4, 6],
            [13, 1],
            [13, 6],
            [7, 12],
          ],
          R.night,
        ),
      )
      .line(2, 14, 11, 3, R.night[4])
      .set(1, 15, R.gold[3]),
  teacup: (s) => {
    s.part((p) => p.ball(8, 6, 6.4, 7, R.cream).fill((_, y) => (y < 5 ? undefined : undefined)));
    s.fill((x, y) => (y < 5 && s.get(x, y) ? undefined : undefined));
    s.rect(2, 4, 12, 2, R.wood[2]).rect(1, 3, 14, 1, R.cream[4]).rect(5, 9, 6, 1, R.blue[2]).rect(4, 13, 8, 1, R.cream[1]);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 16; x++) s.data[y * 16 + x] = 0;
  },
  marble: (s) => void s.ball(8, 8, 6, 6, R.red).line(5, 11, 11, 6, R.gold[3]).line(6, 12, 12, 8, R.copper[3]).rect(5, 4, 2, 2, WHITE),
  soap: (s) =>
    void s.part((p) => p.box(1, 6, 13, 8, R.stone).ball(4, 5, 2.4, 2.4, R.ice).ball(10, 3, 1.8, 1.8, R.ice)).rect(4, 9, 7, 2, R.stone[1]),
  compass: (s) =>
    void s
      .part((p) => p.ball(8, 8.5, 6.6, 6.6, R.gold))
      .ball(8, 8.5, 4.8, 4.8, flat(R.cream[3]))
      .line(8, 8, 5, 6, R.red[2], 1)
      .line(8, 8, 11, 11, INK)
      .rect(7, 0, 2, 2, R.gold[2]),
  tooth: (s) =>
    void s
      .part((p) =>
        p.poly(
          [
            [3, 2],
            [13, 2],
            [13, 9],
            [11, 15],
            [9, 10],
            [7, 10],
            [5, 15],
            [3, 9],
          ],
          R.wood,
        ),
      )
      .line(5, 4, 5, 8, R.wood[4]),
  shell: (s) => {
    s.part((p) => p.ball(8, 9, 6.6, 6, R.pink));
    for (const x of [4, 8, 12]) s.line(8, 14, x, 4, R.pink[1]);
    s.rect(6, 14, 4, 1, R.pink[1]);
  },
  coin: (s) =>
    void s
      .part((p) => p.ball(6, 7, 5, 5, R.iron))
      .part((p) => p.ball(10, 9, 5, 5, R.gold))
      .rect(8, 7, 1, 2, INK)
      .rect(11, 7, 1, 2, INK)
      .rect(8, 11, 4, 1, INK),
  doll: (s) => {
    s.part((p) =>
      p.poly(
        [
          [5, 8],
          [11, 8],
          [14, 15],
          [2, 15],
        ],
        R.teal,
      ),
    );
    s.part((p) => p.ball(8, 5.5, 4, 4, R.cream));
    s.rect(4, 1, 8, 2, R.night[2]).rect(3, 2, 2, 10, R.night[2]).rect(11, 2, 2, 11, R.night[2]).rect(6, 5, 1, 2, INK).rect(9, 5, 1, 2, INK);
  },
  globe: (s) =>
    void s
      .part((p) => p.box(3, 12, 10, 3, R.wood))
      .part((p) => p.ball(8, 7, 6, 6, R.ice))
      .rect(4, 10, 8, 2, WHITE)
      .poly(
        [
          [6, 10],
          [8, 4],
          [10, 10],
        ],
        R.pine[2],
      )
      .set(5, 5, WHITE)
      .set(11, 6, WHITE)
      .set(9, 3, WHITE),
  mitten: (s) =>
    void s.part((p) =>
      p
        .rect(4, 2, 3, 9, R.blue[2])
        .rect(7, 1, 3, 10, R.blue[2])
        .rect(10, 4, 3, 5, R.blue[1])
        .rect(4, 6, 7, 6, R.blue[2])
        .rect(4, 2, 1, 9, R.blue[3])
        .rect(3, 12, 9, 3, R.cream[3]),
    ),
  candle: (s) =>
    void s
      .part((p) => p.rect(5, 6, 6, 8, R.cream[3]).rect(5, 6, 2, 8, R.cream[4]).rect(3, 13, 10, 2, R.gold[2]))
      .line(8, 6, 8, 4, INK)
      .ball(8, 2.5, 1.8, 2.6, flat(R.gold[4]))
      .set(8, 3, R.copper[3]),
  watch: (s) =>
    void s
      .part((p) => p.ball(8, 9, 6, 6, R.gold).rect(7, 0, 2, 4, R.gold[2]))
      .ball(8, 9, 4.4, 4.4, flat(R.cream[4]))
      .line(8, 9, 8, 6, INK)
      .line(8, 9, 10, 10, INK),
};

export const goods: Record<string, Surface> = {
  ...stuffs(),
  ...growing,
  ...magic,
  ...Object.fromEntries(Object.entries(trinkets).map(([name, draw]) => [`trinket-${name}`, icon(draw)])),
};
