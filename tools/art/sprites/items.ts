import { type Colour, INK, METALS, mix, R, type Ramp, WHITE } from '../palette.ts';
import { icon, Surface } from '../surface.ts';
import { bark, dents, folds, grain, rock, scales } from '../texture.ts';

const flat = (c: Colour): Ramp => [c, c, c, c, c];
const WOODS: readonly Ramp[] = [R.wood, R.copper, R.hair, R.bark, R.autumn, R.stone, R.moss, R.teal, R.bone, R.cream];
const FISH: readonly Ramp[] = [R.iron, R.gold, R.copper, R.mint, R.red, R.autumn, R.teal, R.violet, R.ice, R.blue];
/** Gems and linings run through these, so that neighbours never match. */
const GEMS: readonly Ramp[] = [R.red, R.leaf, R.gold, R.violet, R.ice, R.teal, R.pink, R.copper, R.blue, R.red];

/** One drawing per kind of gear; the metal decides its colours. */
const GEAR: Record<string, (s: Surface, m: Ramp, tier: number) => void> = {
  sword: (s, m) => {
    s.part((p) => p.line(12, 2, 5, 9, m[2], 2).line(12, 2, 6, 8, m[4]).line(13, 3, 6, 10, m[1]).set(13, 1, m[4]).set(13, 2, m[3]));
    s.part((p) => p.line(3, 8, 7, 12, R.gold[2], 1).line(3, 7, 8, 12, R.gold[3]));
    s.line(4, 11, 2, 13, R.wood[2]).line(4, 12, 3, 13, R.wood[1]).rect(1, 13, 2, 2, R.gold[2]);
    // The groove along the blade, a wrapped grip, a stone in the guard.
    s.detail(() =>
      s
        .line(11.5, 4, 6.5, 9, m[1], 0.5)
        .line(3.5, 11.5, 4.5, 12.5, R.wood[4], 0.5)
        .line(2.5, 12.5, 3.5, 13.5, R.wood[4], 0.5)
        .rect(5, 9.5, 1, 1, R.red[3])
        .rect(1, 13, 1, 0.5, R.gold[4]),
    );
  },
  hammer: (s, m) => {
    s.line(9, 6, 2, 13, R.wood[3]).line(10, 6, 3, 13, R.wood[1]);
    s.part((p) =>
      p
        .poly(
          [
            [5, 4],
            [9, 0],
            [16, 7],
            [12, 11],
          ],
          m,
        )
        .line(6, 4, 9, 1, m[4])
        .line(8, 6, 11, 3, m[1])
        .shade(m, dents(4))
        .detail((q) => q.line(10.5, 9, 14, 5.5, m[1], 0.5).line(11, 9.5, 14.5, 6, m[4], 0.5)),
    );
  },
  spear: (s, m) => {
    s.line(8, 7, 1, 14, R.wood[3]).line(9, 7, 2, 14, R.wood[1]);
    s.part((p) =>
      p
        .poly(
          [
            [16, 0],
            [14, 8],
            [9, 9],
            [7, 7],
            [8, 2],
          ],
          m[1],
        )
        .poly(
          [
            [16, 0],
            [11, 7],
            [7, 7],
            [8, 2],
          ],
          m[3],
        )
        .line(14, 1, 8, 7, m[4]),
    );
    s.line(6, 6, 9, 9, R.gold[3]);
  },
  shield: (s, m, tier) => {
    s.part((p) => {
      p.poly(
        [
          [2, 2],
          [8, 1],
          [14, 2],
          [14, 8],
          [8, 15],
          [2, 8],
        ],
        m[1],
      );
      p.poly(
        [
          [3, 3],
          [8, 2],
          [13, 3],
          [13, 8],
          [8, 13.6],
          [3, 8],
        ],
        [R.wood, R.leaf, R.red, R.wood, R.violet, R.slate, R.blue, R.night, R.red, R.violet][tier] as Ramp,
      );
      p.line(2, 2, 13, 2, m[3]).line(2, 2, 2, 8, m[3]);
    });
    s.rect(7, 4, 2, 7, m[3]).rect(5, 6, 6, 2, m[3]).set(7, 6, m[4]);
    s.detail(() => {
      s.rect(8.5, 4, 0.5, 7, m[1]).rect(5, 7.5, 6, 0.5, m[1]).rect(7, 4, 0.5, 7, m[4]);
      for (const [x, y] of [
        [2, 3.5],
        [13.5, 3.5],
        [2, 7.5],
        [13.5, 7.5],
        [7.75, 13.5],
      ] as const)
        s.rect(x, y, 0.5, 0.5, m[4]);
    });
  },
  hood: (s, m) => {
    s.part((p) =>
      p
        .ball(8, 8, 6.5, 6.6, m)
        .poly(
          [
            [2, 9],
            [14, 9],
            [13, 14],
            [3, 14],
          ],
          m[2],
        )
        .rect(12, 9, 2, 5, m[1])
        .shade(m, (x, y) => (Math.sin((Math.atan2(y - 9, x - 8) + 4) * 7) < -0.55 ? -0.7 : 0)),
    );
    s.ball(8, 10, 4, 4.4, flat(INK)).rect(4, 13, 8, 1, m[1]).line(5, 5, 10, 5, m[1]);
    s.rect(7, 2, 2, 2, R.gold[3]);
  },
  tunic: (s, m) => {
    s.part((p) =>
      p
        .poly(
          [
            [5, 2],
            [11, 2],
            [15, 5],
            [14, 9],
            [12, 8],
            [12, 14],
            [4, 14],
            [4, 8],
            [2, 9],
            [1, 5],
          ],
          m,
        )
        .line(4, 7, 4, 13, m[3])
        .line(11, 8, 11, 13, m[1])
        .shade(m, folds(8, -8, 13, 4)),
    );
    s.poly(
      [
        [6, 2],
        [10, 2],
        [8, 5],
      ],
      INK,
    )
      .rect(4, 10, 8, 2, R.wood[2])
      .rect(7, 10, 2, 2, R.gold[3])
      .detail((q) => {
        q.rect(4, 10, 3, 0.5, R.wood[3])
          .rect(9, 10, 3, 0.5, R.wood[3])
          .rect(7.5, 10.5, 1, 1, R.wood[1])
          .line(7, 4, 9, 5, R.cream[3], 0.5)
          .line(9, 4, 7, 5, R.cream[3], 0.5);
        for (const x of [2.5, 12.5]) q.line(x, 7, x + 1, 7.5, m[4], 0.5);
      });
  },
  boots: (s, m) => {
    s.part((p) =>
      p.rect(2, 3, 4, 8, m[2]).rect(2, 3, 1, 8, m[3]).rect(2, 10, 6, 3, m[2]).rect(2, 13, 6, 1, R.wood[1]).rect(2, 3, 4, 2, m[3]),
    );
    s.part((p) =>
      p.rect(9, 3, 4, 8, m[2]).rect(9, 3, 1, 8, m[3]).rect(9, 10, 6, 3, m[1]).rect(9, 13, 6, 1, R.wood[1]).rect(9, 3, 4, 2, m[3]),
    );
    s.detail(() => {
      // Laces, and a cuff turned over.
      for (const x of [3.5, 10.5]) {
        for (const y of [6, 7.5, 9]) s.line(x, y, x + 1.5, y + 0.5, R.cream[3], 0.5);
        s.rect(x - 1.5, 4.5, 4, 0.5, m[1]).rect(x + 2, 11, 2, 0.5, m[4]);
      }
    });
  },
  ring: (s, m, tier) => {
    s.part((p) =>
      p
        .ball(8, 10, 5, 5, m)
        .shade(m, (x, y) => (Math.sin(Math.atan2(y - 9.5, x - 7.5) * 14) > 0.8 ? -0.7 : 0))
        .ball(8, 10, 2.8, 2.8, flat(INK)),
    );
    s.erase((x, y) => Math.hypot(x + 0.5 - 8, y + 0.5 - 10) < 2.3);
    s.part((p) =>
      p
        .poly(
          [
            [5, 3],
            [8, 0.5],
            [11, 3],
            [8, 6.5],
          ],
          GEMS[tier] as Ramp,
        )
        .set(7, 2, WHITE),
    );
  },
  amulet: (s, m, tier) => {
    s.line(2, 1, 6, 7, m[2]).line(13, 1, 9, 7, m[2]).set(3, 2, m[4]).set(12, 2, m[4]);
    s.part((p) => p.ball(8, 10.5, 4.5, 4.5, m));
    s.ball(8, 10.5, 2.6, 2.6, GEMS[(tier + 3) % 10] as Ramp).set(7, 9, WHITE);
  },
  axe: (s, m) => {
    s.line(11, 3, 2, 13, R.wood[3]).line(12, 3, 3, 13, R.wood[1]);
    s.part((p) =>
      p
        .poly(
          [
            [6, 1],
            [11, 3],
            [13, 5],
            [15, 10],
            [10, 11],
            [9, 7],
            [5, 6],
          ],
          m,
        )
        .line(6, 1, 5, 5, m[4])
        .line(14, 10, 10, 10, m[4])
        .detail((q) => q.line(8, 4, 12, 8, m[1], 0.5).line(8.5, 3.5, 12.5, 7.5, m[4], 0.5)),
    );
    s.rect(1, 13, 2, 2, R.gold[2]);
  },
  dagger: (s, m) => {
    s.part((p) => p.line(11, 4, 7, 8, m[2], 2).line(11, 4, 7, 8, m[4]).set(12, 3, m[4]).set(13, 3, m[3]).set(12, 5, m[1]));
    s.part((p) => p.line(4, 7, 8, 11, R.gold[2]).line(4, 6, 9, 11, R.gold[3]));
    s.line(5, 10, 3, 12, R.red[2]).line(5, 11, 4, 12, R.red[1]).rect(2, 12, 2, 2, R.gold[2]);
  },
  staff: (s, m, tier) => {
    s.line(9, 7, 2, 14, R.wood[3]).line(10, 7, 3, 14, R.wood[1]);
    s.part((p) => p.line(8, 7, 7, 3, m[2]).line(7, 3, 9, 1, m[3]).line(10, 9, 14, 8, m[2]).line(14, 8, 15, 6, m[1]));
    s.part((p) => p.ball(11.5, 4.5, 3, 3, GEMS[tier] as Ramp));
    s.set(10, 3, WHITE).detail((q) => q.rect(12.5, 5.5, 1, 0.5, (GEMS[tier] as Ramp)[4]));
  },
  helm: (s, m) => {
    s.part((p) => p.ball(8, 7.5, 6.4, 6.4, m).rect(2, 7, 12, 6, m[2]).rect(2, 7, 2, 6, m[3]).rect(12, 7, 2, 6, m[1]).shade(m, dents(6)));
    s.rect(4, 7, 8, 2, INK).rect(7, 7, 2, 7, INK).rect(7, 1, 2, 6, m[4]).rect(2, 13, 4, 1, m[1]).rect(10, 13, 4, 1, m[1]);
    s.detail(() => {
      for (const [x, y] of [
        [3, 10.5],
        [5, 10.5],
        [3, 12],
        [5, 12],
        [10, 10.5],
        [12, 10.5],
        [10, 12],
        [12, 12],
      ] as const)
        s.rect(x, y, 0.5, 0.5, m[1]).rect(x, y + 0.5, 0.5, 0.5, m[4]);
      s.rect(4, 6.5, 8, 0.5, m[4]);
    });
    s.part((p) =>
      p
        .line(8, 0, 12, 1, R.red[2], 2)
        .line(12, 1, 14, 4, R.red[1], 2)
        .shade(R.red, (x, y) => (Math.sin((x - y) * 3) > 0.5 ? 0.9 : 0)),
    );
  },
  hat: (s, m, tier) => {
    s.part((p) =>
      p
        .poly(
          [
            [4, 11],
            [7, 3],
            [11, 0],
            [14, 3],
            [11, 4],
            [12, 11],
          ],
          m,
        )
        .shade(m, (x, y) => (Math.sin(y * 1.5 - x * 0.6) < -0.75 ? -0.8 : 0)),
    );
    s.part((p) => p.ball(8, 12, 7.6, 2.6, m));
    s.rect(4, 9, 8, 2, (GEMS[tier] as Ramp)[2]).rect(7, 9, 2, 2, R.gold[3]);
    s.detail(() =>
      s
        .rect(4, 9, 3, 0.5, (GEMS[tier] as Ramp)[3])
        .rect(7.5, 9.5, 1, 1, (GEMS[tier] as Ramp)[1])
        .rect(9, 5, 0.5, 1.5, m[4])
        .rect(8.5, 5.5, 1.5, 0.5, m[4]),
    );
  },
  plate: (s, m) => {
    s.part((p) => p.ball(3.5, 5, 3, 3, m).ball(12.5, 5, 3, 3, m));
    s.part((p) =>
      p
        .poly(
          [
            [4, 2],
            [12, 2],
            [13, 8],
            [11, 14],
            [5, 14],
            [3, 8],
          ],
          m,
        )
        .rect(7, 4, 2, 9, m[3])
        .rect(7, 4, 1, 9, m[4])
        .line(4, 9, 11, 9, m[1])
        .line(5, 12, 10, 12, m[1])
        .shade(m, dents(11)),
    );
    s.rect(6, 2, 4, 1, INK).detail((q) => {
      q.line(4.5, 9.5, 11.5, 9.5, m[4], 0.5).line(5.5, 12.5, 10.5, 12.5, m[4], 0.5);
      for (const [x, y] of [
        [4, 4],
        [11.5, 4],
        [5, 10.5],
        [10.5, 10.5],
      ] as const)
        q.rect(x, y, 0.5, 0.5, m[4]).rect(x, y + 0.5, 0.5, 0.5, m[1]);
    });
  },
  robe: (s, m, tier) => {
    s.part((p) =>
      p
        .poly(
          [
            [5, 1],
            [11, 1],
            [15, 6],
            [13, 9],
            [11, 7],
            [14, 15],
            [2, 15],
            [5, 7],
            [3, 9],
            [1, 6],
          ],
          m,
        )
        .line(5, 9, 4, 14, m[1])
        .line(11, 9, 12, 14, m[1])
        .shade(m, folds(8, -4, 11, 5)),
    );
    const trim = GEMS[(tier + 5) % 10] as Ramp;
    s.rect(7, 2, 2, 13, trim[2]).rect(7, 2, 1, 13, trim[3]).rect(5, 8, 6, 1, R.gold[3]).rect(2, 14, 12, 1, trim[2]);
    s.detail(() => {
      for (let x = 2; x < 14; x += 2) s.rect(x, 14, 1, 0.5, trim[4]);
      s.rect(7.5, 8, 1, 1, trim[3]).rect(5, 8.5, 6, 0.5, R.gold[1]).rect(8.5, 9, 0.5, 3, R.gold[3]);
    });
  },
  gloves: (s, m) => {
    for (const [x, y] of [
      [0, 3],
      [7, 1],
    ] as const)
      s.part((p) =>
        p
          .rect(x + 1, y + 8, 6, 4, m[1])
          .rect(x + 1, y + 8, 6, 1, m[3])
          .rect(x + 1, y + 2, 6, 6, m[2])
          .rect(x + 1, y + 1, 1, 6, m[3])
          .rect(x + 3, y, 1, 5, m[3])
          .rect(x + 5, y + 1, 1, 4, m[3])
          .rect(x + 7, y + 4, 2, 3, m[2])
          .detail((q) => {
            for (const i of [2.5, 4.5]) q.rect(x + i, y + 2, 0.5, 3, m[1]);
            q.rect(x + 1, y + 10, 6, 0.5, m[3])
              .rect(x + 1, y + 10.5, 6, 0.5, m[0])
              .rect(x + 2, y + 6, 3, 0.5, m[3]);
          }),
      );
  },
  cloak: (s, m, tier) => {
    s.part((p) =>
      p
        .poly(
          [
            [5, 2],
            [11, 2],
            [14, 12],
            [12, 15],
            [10, 13],
            [8, 15],
            [5, 13],
            [3, 15],
            [1, 12],
          ],
          m,
        )
        .line(6, 5, 4, 12, m[1])
        .line(10, 5, 11, 12, m[1])
        .line(8, 5, 8, 12, m[3])
        .shade(m, folds(8, -6, 15, 6)),
    );
    s.part((p) => p.rect(4, 1, 8, 3, (GEMS[tier] as Ramp)[2]).rect(4, 1, 8, 1, (GEMS[tier] as Ramp)[3]));
    s.rect(7, 2, 2, 2, R.gold[4]).detail((q) => q.rect(7.5, 2.5, 1, 1, R.red[2]).rect(4, 3.5, 8, 0.5, (GEMS[tier] as Ramp)[1]));
  },
};

/** The five tools, in the metal they are made of. */
const TOOLS: Record<string, (s: Surface, m: Ramp) => void> = {
  axe: (s, m) => {
    s.line(10, 4, 3, 13, R.wood[3]).line(11, 4, 4, 13, R.wood[1]);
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
          m,
        )
        .line(14, 5, 13, 9, m[4]),
    );
  },
  pick: (s, m) => {
    s.line(9, 6, 2, 13, R.wood[3]).line(10, 6, 3, 13, R.wood[1]);
    s.part((p) => p.line(3, 3, 8, 3, m[3], 2).line(8, 3, 12, 7, m[2], 2).line(12, 7, 12, 12, m[2], 2).rect(3, 3, 5, 1, m[4]));
  },
  rod: (s, m) => {
    s.line(1, 14, 11, 1, m[3])
      .line(2, 14, 12, 1, m[1])
      .line(12, 2, 12, 9, R.cream[3])
      .rect(11, 9, 3, 3, R.red[2])
      .rect(11, 9, 3, 1, WHITE)
      .line(12, 12, 12, 13, R.iron[4])
      .line(10, 14, 12, 14, R.iron[4]);
    s.part((p) => p.ball(5, 11, 2.4, 2.4, m));
  },
  hammer: (s, m) => {
    s.line(9, 6, 3, 13, R.wood[3]).line(10, 6, 4, 13, R.wood[1]);
    s.part((p) => p.rect(5, 2, 9, 5, m[2]).rect(5, 2, 9, 1, m[4]).rect(5, 6, 9, 1, m[1]).rect(13, 2, 2, 5, m[3]).rect(4, 3, 1, 3, m[1]));
  },
  sickle: (s, m) => {
    s.line(5, 11, 3, 14, R.wood[3]).line(6, 11, 4, 14, R.wood[1]);
    s.part((p) =>
      p.fill((x, y) => {
        const a = Math.hypot(x + 0.5 - 8, y + 0.5 - 7);
        const b = Math.hypot(x + 0.5 - 9.4, y + 0.5 - 8.4);
        return a < 6.6 && b > 4.9 && !(x > 9 && y > 9) ? (a > 5.4 ? m[4] : a > 4 ? m[3] : m[2]) : undefined;
      }),
    );
  },
};

const gear = (): Record<string, Surface> => {
  const out: Record<string, Surface> = {};
  for (const [kind, draw] of Object.entries(GEAR))
    METALS.forEach((m, tier) => (out[`${kind}-${tier + 1}`] = icon((s) => draw(s, m, tier))));
  for (const [tool, draw] of Object.entries(TOOLS))
    METALS.forEach((m, tier) => (out[`tool-${tool}-${tier + 1}`] = icon((s) => draw(s, m))));
  return out;
};

const materials = (): Record<string, Surface> => {
  const out: Record<string, Surface> = {};
  METALS.forEach((m, i) => {
    out[`ore-${i + 1}`] = icon((s) => {
      s.poly(
        [
          [2, 9],
          [5, 4],
          [10, 3],
          [14, 8],
          [13, 13],
          [4, 14],
        ],
        R.stone,
      )
        .shade(R.stone, rock(6))
        .ball(6, 8, 2, 2, m)
        .ball(10.5, 6.5, 1.8, 1.8, m)
        .ball(10, 11, 2.4, 1.8, m);
      s.set(5, 7, m[4]).set(10, 6, m[4]);
    });
    out[`bar-${i + 1}`] = icon((s) =>
      s
        .poly(
          [
            [4, 5],
            [12, 5],
            [15, 12],
            [1, 12],
          ],
          m[2],
        )
        .poly(
          [
            [4, 5],
            [12, 5],
            [13, 8],
            [3, 8],
          ],
          m[3],
        )
        .rect(5, 6, 5, 1, m[4])
        .rect(1, 11, 14, 1, m[1])
        .shade(m, dents(12))
        .detail((q) => q.rect(6, 9, 4, 0.5, m[1]).rect(6, 9.5, 4, 0.5, m[4]).rect(7.5, 8.5, 1, 1.5, m[1])),
    );
  });
  WOODS.forEach((w, i) => {
    out[`log-${i + 1}`] = icon((s) => {
      s.part((p) =>
        p
          .poly(
            [
              [5, 3],
              [13, 1],
              [15, 6],
              [7, 9],
            ],
            w,
          )
          .line(7, 4, 13, 2, w[4])
          .shade(w, (x, y) => bark(3)(y * 1.2, x * 0.9)),
      );
      s.part((p) =>
        p
          .poly(
            [
              [2, 8],
              [12, 6],
              [14, 12],
              [4, 15],
            ],
            w,
          )
          .line(6, 10, 12, 8, w[1])
          .line(5, 8, 11, 7, w[4])
          .shade(w, (x, y) => bark(5)(y * 1.2, x * 0.9)),
      );
      s.part((p) => p.ball(3.8, 11.5, 2.9, 3.5, flat(R.wood[4])));
      s.ball(3.8, 11.5, 1.5, 2, flat(R.wood[3])).set(3, 11, w[1]);
      s.shade(R.wood, (x, y) => (x < 7 && Math.sin(Math.hypot((x - 3.3) / 1.2, (y - 11) / 1.6) * 9) < -0.3 ? -0.7 : 0));
    });
  });
  const fish = (s: Surface, f: Ramp): Surface =>
    s
      .part((p) =>
        p
          .poly(
            [
              [10, 8],
              [15, 3],
              [14, 8],
              [15, 13],
            ],
            f,
          )
          .ball(6.5, 8, 5.8, 4, f)
          .shade(f, (x, y) => (x > 5 && x < 11 ? scales(1.8, 0.7)(x, y) : 0)),
      )
      .detail((q) =>
        q
          .line(4.5, 5.5, 4.5, 10, f[1], 0.5)
          .line(12, 6.5, 14, 5, f[1], 0.5)
          .line(12, 9.5, 14, 11, f[1], 0.5)
          .rect(3, 7, 0.5, 0.5, WHITE)
          .line(1.5, 9.5, 3, 9.5, f[0], 0.5),
      )
      .rect(3, 7, 1, 2, INK)
      .line(9, 6, 9, 10, f[1]);
  FISH.forEach((f, i) => {
    out[`fish-${i + 1}`] = icon((s) => fish(s, f));
    // Cooked: browned, on a wooden board.
    out[`meal-${i + 1}`] = icon((s) => {
      s.part((p) => p.ball(8, 10, 7.4, 4.6, R.wood).shade(R.wood, grain(true, 2)));
      const cooked = fish(new Surface(16, 16, s.k), f).map((c) => mix(c, R.copper[2], 0.5));
      s.stamp(cooked, 0, -1).line(5, 5, 4, 9, R.wood[1]).line(8, 5, 7, 9, R.wood[1]);
      if (i % 3 === 2) s.rect(11, 11, 2, 2, R.gold[3]);
      if (i % 2) s.rect(4, 12, 2, 1, R.leaf[3]).set(6, 11, R.leaf[2]);
      if (i > 5) s.rect(10, 4, 2, 2, R.red[3]).set(10, 4, R.red[4]);
    });
  });
  return out;
};

/** What waits in the dungeon chests. Each one is an ability and opens a way somewhere. */
const treasures: Record<string, Surface> = {
  'skill-slash': icon((s) => {
    s.fill((x, y) => {
      const a = Math.hypot(x - 4, y - 12);
      return a > 7.5 && a < 11.5 && x > 2 && y < 14 ? (a > 10 ? WHITE : a > 9 ? R.ice[3] : R.ice[2]) : undefined;
    });
    s.line(3, 13, 6, 10, R.gold[3]);
  }),
  'skill-spin': icon((s) => {
    s.fill((x, y) => {
      const a = Math.hypot(x + 0.5 - 8, y + 0.5 - 8);
      const t = Math.atan2(y - 8, x - 8);
      return a > 4.6 && a < 7.4 && !(t > -0.9 && t < 0) ? (a > 6.2 ? R.gold[3] : R.copper[2]) : undefined;
    });
    s.poly(
      [
        [9, 1],
        [15, 4],
        [10, 7],
      ],
      R.gold[4],
    )
      .line(6, 10, 10, 6, R.iron[4], 1)
      .line(5, 9, 7, 11, R.gold[2]);
  }),
  bomb: icon((s) => {
    s.part((p) => p.ball(7.5, 9.5, 5.8, 5.6, R.slate).rect(9, 3, 3, 3, R.slate[3]));
    s.line(11, 3, 13, 1, R.wood[3]).rect(13, 0, 2, 2, R.gold[4]).set(12, 0, R.copper[3]).set(5, 7, WHITE).set(4, 8, WHITE);
  }),
  bow: icon((s) => {
    s.line(4, 1, 4, 14, R.cream[3]);
    s.part((p) => {
      p.grid(
        4,
        0,
        `
aab.....
.abb....
..abb...
...abb..
....ab..
....abb.
.....ab.
.....ab.
.....ab.
.....ab.
....abb.
....ab..
...abb..
..abb...
.abb....
aab.....`,
        { a: R.copper[3], b: R.copper[1] },
      );
    });
    s.line(1, 8, 12, 8, R.wood[4]).rect(12, 7, 2, 3, R.iron[4]).set(14, 8, R.iron[4]).rect(0, 7, 2, 1, R.red[3]).rect(0, 9, 2, 1, R.red[3]);
  }),
  lamp: icon((s) => {
    s.part((p) => p.rect(5, 3, 6, 2, R.gold[2]).rect(4, 13, 8, 2, R.gold[2]).rect(4, 13, 8, 1, R.gold[3]).rect(4, 5, 8, 8, R.gold[1]));
    s.rect(5, 5, 6, 8, R.red[1]).ball(8, 9.5, 2.8, 3.4, flat(R.copper[3])).ball(8, 10.5, 1.6, 2, flat(R.gold[4]));
    s.line(5, 2, 7, 0, R.gold[2]).line(10, 2, 8, 0, R.gold[2]);
  }),
  grapnel: icon((s) => {
    s.part((p) => {
      p.grid(
        1,
        0,
        `
......cc......
.....c..c.....
......cc......
......ab......
......ab......
......ab......
......ab......
.a....ab....a.
aab...ab...aab
.ab...ab...ab.
.abb..ab..abb.
..abb.ab.abb..
...abbabbbb...
....abbbbb....
......bb......`,
        { a: R.iron[3], b: R.iron[2], c: R.cream[2] },
      );
    });
  }),
  handbell: icon((s) => {
    s.part((p) => p.rect(7, 0, 3, 5, R.wood[2]).rect(7, 0, 1, 5, R.wood[3]));
    s.part((p) =>
      p
        .poly(
          [
            [6, 4],
            [11, 4],
            [12, 10],
            [14, 13],
            [2, 13],
            [5, 10],
          ],
          R.gold,
        )
        .rect(2, 12, 13, 1, R.gold[1]),
    );
    s.rect(7, 14, 3, 1, R.gold[1]).line(6, 6, 5, 10, R.gold[4]);
  }),
};

const curios: Record<string, Surface> = {
  'curio-puddling': icon((s) => s.ball(8, 8, 5.5, 5.5, R.teal).line(5, 10, 10, 5, R.ice[3]).line(6, 11, 11, 6, R.blue[2]).set(5, 5, WHITE)),
  'curio-thornhog': icon((s) =>
    s
      .poly(
        [
          [2, 14],
          [11, 2],
          [14, 5],
        ],
        R.wood,
      )
      .line(4, 12, 12, 3, R.wood[4])
      .rect(1, 13, 2, 2, R.red[3]),
  ),
  'curio-gadabout': icon((s) => {
    s.part((p) => p.ball(8, 10, 6, 4.5, R.hair).rect(3, 6, 11, 2, R.hair[3]));
    s.line(8, 6, 12, 1, R.leaf[2]).ball(12, 2, 2.4, 1.6, R.leaf).rect(6, 10, 4, 1, R.gold[3]);
  }),
  'curio-capling': icon((s) => {
    for (const [x, y] of [
      [4, 4],
      [10, 3],
      [7, 8],
      [12, 9],
      [4, 11],
      [9, 13],
    ] as const)
      s.ball(x + 0.5, y + 0.5, 2, 2, R.gold);
  }),
  'curio-mothlamp': icon((s) =>
    s
      .poly(
        [
          [2, 13],
          [3, 5],
          [9, 1],
          [14, 3],
          [12, 10],
          [7, 14],
        ],
        R.gold,
      )
      .ball(8, 7, 2.6, 2.6, R.red)
      .ball(8, 7, 1, 1, flat(INK))
      .line(2, 13, 5, 9, R.gold[1]),
  ),
  'curio-barkling': icon((s) => {
    s.part((p) => p.ball(8, 10, 4.5, 5, R.wood));
    s.part((p) => p.ball(8, 6, 5.5, 3, R.bark).rect(7, 1, 2, 3, R.bark[3]));
  }),
  'curio-cobble': icon((s) => {
    s.part((p) => p.ball(8, 9, 6, 6, R.stone));
    s.ball(8, 9, 3.6, 3.8, flat(R.violet[1]))
      .poly(
        [
          [6, 12],
          [7, 7],
          [8, 12],
        ],
        R.violet[3],
      )
      .poly(
        [
          [8, 12],
          [10, 8],
          [11, 12],
        ],
        R.violet[4],
      )
      .poly(
        [
          [4.5, 9],
          [6, 6],
          [7, 9],
        ],
        R.violet[2],
      );
  }),
  'curio-sootling': icon((s) =>
    s
      .part((p) =>
        p.poly(
          [
            [2, 10],
            [5, 5],
            [11, 4],
            [14, 9],
            [11, 14],
            [4, 14],
          ],
          R.slate,
        ),
      )
      .line(5, 11, 7, 8, R.copper[3])
      .line(7, 8, 11, 10, R.copper[3])
      .set(7, 8, R.gold[4])
      .set(10, 6, R.slate[3]),
  ),
  'curio-kettlebat': icon((s) => {
    s.part((p) => p.ball(8, 9, 5.5, 5.5, R.copper).rect(6, 2, 4, 2, R.copper[1]).rect(5, 3, 6, 1, R.copper[3]));
    s.line(12, 8, 15, 5, R.copper[2]).rect(7, 0, 2, 2, R.gold[3]);
  }),
  'curio-squelch': icon((s) => {
    s.ball(8, 8, 6, 6, R.pink).fill((x, y) => {
      const a = Math.hypot(x + 0.5 - 8, y + 0.5 - 8);
      return a < 3.8 ? (a < 1.8 ? R.pink[4] : R.pink[1]) : undefined;
    });
  }),
  'curio-snapjaw': icon((s) =>
    s
      .poly(
        [
          [3, 2],
          [12, 2],
          [9, 14],
          [6, 9],
        ],
        R.bone,
      )
      .rect(3, 2, 9, 2, R.pink[2])
      .line(5, 5, 7, 11, WHITE),
  ),
  'curio-drowner': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [8, 1],
          [14, 3],
          [13, 10],
          [8, 15],
          [3, 10],
          [2, 3],
        ],
        R.gold,
      ),
    );
    s.poly(
      [
        [8, 4],
        [9.5, 7],
        [12, 7],
        [10, 9],
        [11, 12],
        [8, 10],
        [5, 12],
        [6, 9],
        [4, 7],
        [6.5, 7],
      ],
      R.gold[4],
    )
      .rect(3, 3, 2, 2, R.teal[2])
      .set(12, 9, R.teal[2]);
  }),
  'curio-flurry': icon((s) => {
    for (const [x, y] of [
      [8, 0],
      [1, 4],
      [1, 12],
      [8, 15],
      [14, 12],
      [14, 4],
    ] as const)
      s.line(7.5, 8, x, y, R.ice[3]);
    s.ball(8, 8, 2.4, 2.4, R.ice);
    for (const [x, y] of [
      [6, 3],
      [9, 3],
      [6, 13],
      [9, 13],
    ] as const)
      s.set(x, y, R.ice[4]);
  }),
  'curio-rimeguard': icon((s) => {
    s.part((p) => p.ball(8, 5, 4.4, 4.4, R.ice).ball(8, 5, 1.8, 1.8, flat(R.blue[1])));
    s.part((p) => p.rect(7, 8, 2, 7, R.ice[2]).rect(9, 11, 3, 1, R.ice[2]).rect(9, 13, 2, 2, R.ice[2]));
  }),
  'curio-tollwraith': icon((s) => {
    s.part((p) => p.ball(8, 7, 6.4, 5.6, R.night));
    s.line(4, 5, 12, 5, R.night[3]).rect(7, 11, 2, 4, R.gold[2]).rect(6, 13, 4, 2, R.gold[3]).set(5, 4, R.ice[3]).set(10, 8, R.ice[2]);
  }),
};

export const items: Record<string, Surface> = { ...gear(), ...materials(), ...treasures, ...curios };
