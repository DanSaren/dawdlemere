/**
 * Spells, one for each kind of rune, and the spark that costs nothing. Every
 * spell has a sign for the page, something that flies (painted flying to the
 * right) and what happens where it lands. How they travel is up to the game.
 */
import { hash } from '../noise.ts';
import { R, type Ramp, WHITE } from '../palette.ts';
import { FINE, icon, Surface, softly } from '../surface.ts';

type Point = readonly [number, number];
const TAU = Math.PI * 2;
/** Frames keep their full size, so that they stay in register. */
const frames = (w: number, h: number, count: number, draw: (s: Surface, n: number) => void): Surface[] =>
  Array.from({ length: count }, (_, n) =>
    softly(() => {
      const s = new Surface(w, h, FINE);
      draw(s, n);
      return s;
    }),
  );
const glow = (c: number): Ramp => [c, c, c, c, c];
/** A shape given around its own middle, turned and moved into place. */
const placed = (points: readonly Point[], x: number, y: number, angle = 0, size = 1): Point[] =>
  points.map(([a, b]) => [x + (a * Math.cos(angle) - b * Math.sin(angle)) * size, y + (a * Math.sin(angle) + b * Math.cos(angle)) * size]);
const star = (s: Surface, x: number, y: number, long: number, wide: number, colour: number, turn = 0): void => {
  const points: Point[] = Array.from({ length: 8 }, (_, i) => {
    const r = i % 2 ? wide : long;
    return [Math.cos((i / 8) * TAU) * r, Math.sin((i / 8) * TAU) * r];
  });
  s.poly(placed(points, x, y, turn), colour);
};

// ---- What flies. Twenty units square, the middle at (10, 10), heading right.

const seed = (s: Surface, n: number): void => {
  // A thistle seed: a hard little point, and all the fluff behind it.
  for (let i = -3; i <= 3; i++) {
    const bend = i * 1.5 + Math.sin(n * 1.7 + i) * 0.7;
    s.line(8, 10, 2.5 + Math.abs(i) * 0.6, 10 + bend, i % 2 ? R.pink[3] : R.cream[4], 0.5);
    s.dot(5, Math.round((10 + bend) * FINE), WHITE);
  }
  s.part((p) =>
    p.poly(
      [
        [7, 8.4],
        [12, 8],
        [17.4, 10],
        [12, 12],
        [7, 11.6],
      ],
      R.leaf,
    ),
  );
  s.line(9, 9.3, 14, 9.4, R.leaf[4], 0.5);
};
const drop = (s: Surface, n: number): void => {
  const squash = [0, 0.7, 0, -0.7][n] as number;
  s.poly(
    [
      [1.5, 10],
      [9, 7 - squash * 0.5],
      [9, 13 + squash * 0.5],
    ],
    R.blue[3],
  )
    .line(2, 8, 6, 8, R.blue[4], 0.5)
    .line(3, 12.4, 6, 12.4, R.blue[4], 0.5);
  s.part((p) => p.ball(11.5, 10, 5 + squash, 4.4 - squash, R.blue, 0.12));
  s.ball(10, 8.4, 1.6, 1, glow(WHITE)).rect(14, 11.6, 1, 0.5, R.blue[4]);
};
const moth = (s: Surface, n: number): void => {
  const up = [1, 0.55, 0.15, 0.55][n] as number;
  s.part((p) =>
    p
      .poly(
        [
          [11, 10],
          [5, 10 - 8 * up],
          [3.4, 10 - 4 * up],
          [7, 10],
        ],
        R.violet,
      )
      .poly(
        [
          [12, 10],
          [14.4, 10 - 8.4 * up],
          [9, 10 - 7 * up],
          [9, 10],
        ],
        R.violet,
      )
      .poly(
        [
          [11, 10.4],
          [6, 10.6 + 4 * up],
          [4.4, 10.6 + 1.6 * up],
          [8, 10],
        ],
        R.violet[1],
      ),
  );
  s.ball(10.6, 10 - 5 * up, 1, 1 * up + 0.3, glow(R.gold[4]));
  s.part((p) => p.ball(11, 10.4, 3, 1.3, R.cream))
    .line(13.6, 9.6, 15.6, 8, R.cream[4], 0.5)
    .line(13.6, 10, 16, 9.2, R.cream[4], 0.5);
};
/** Not flying at all: a root that comes out of the ground, frame by frame. */
const root = (s: Surface, n: number): void => {
  const h = [4, 9, 14, 17][n] as number;
  s.part((p) =>
    p
      .poly(
        [
          [6, 20],
          [7.4, 20 - h * 0.55],
          [11.4 + h * 0.12, 20 - h],
          [10.8, 20 - h * 0.5],
          [13.4, 20],
        ],
        R.bark,
      )
      .shade(R.bark, (x, y) => Math.sin(x * 2.2 + y * 0.8) * 0.9),
  );
  if (n > 1) {
    s.part((p) =>
      p
        .poly(
          [
            [8, 20 - h * 0.4],
            [4, 20 - h * 0.62],
            [8.6, 20 - h * 0.56],
          ],
          R.bark[2],
        )
        .poly(
          [
            [11, 20 - h * 0.3],
            [15, 20 - h * 0.46],
            [11, 20 - h * 0.44],
          ],
          R.bark[2],
        ),
    );
    s.part((p) => p.ball(5, 20 - h * 0.72, 1.8, 1.2, R.moss)).part((p) => p.ball(14.6, 20 - h * 0.56, 1.8, 1.2, R.moss));
  }
  for (let i = 0; i < 6; i++) s.rect(4 + i * 2.2, 19 - (i % 3) * 0.5, 1, 1, i % 2 ? R.wood[2] : R.wood[1]);
};
const steam = (s: Surface, n: number): void => {
  const puffs: readonly (readonly [number, number, number])[] = [
    [4, 11, 2.2],
    [7.4, 8.6, 3],
    [10, 12, 3.4],
    [13.6, 9, 4],
  ];
  s.part((p) => {
    puffs.forEach(([x, y, r], i) =>
      p.ball(x, y + Math.sin(n * 1.6 + i * 2) * 0.8, r + Math.cos(n * 1.6 + i) * 0.5, r * 0.9, R.pewter, 0.35),
    );
  });
  s.line(1, 10, 5, 10, R.copper[4], 0.5).ball(14.4, 8, 1.6, 1.1, glow(WHITE));
};
const fire = (s: Surface, n: number): void => {
  const lick = (i: number): number => Math.sin(n * 1.57 + i * 2.1);
  s.part((p) =>
    p.poly(
      [
        [12, 5],
        [6, 5.6 + lick(0)],
        [1 + lick(1), 7.4],
        [5, 9],
        [0.4 - lick(2), 10.6],
        [5.4, 11.6],
        [2 + lick(0), 14],
        [7, 14.6 - lick(1)],
        [12, 15],
      ],
      R.red[2],
    ),
  );
  s.poly(
    [
      [12, 6.6],
      [6, 7.4 + lick(1) * 0.6],
      [3.6 + lick(2), 10],
      [6, 12.4],
      [12, 13.4],
    ],
    R.copper[3],
  );
  s.part((p) => p.ball(12.4, 10, 5.2, 5, R.autumn, 0.2));
  s.ball(13, 10, 3.6, 3.4, glow(R.gold[3])).ball(13.8, 9.4, 2, 1.8, glow(R.gold[4])).ball(14.2, 9, 0.8, 0.7, glow(WHITE));
};
const wave = (s: Surface, n: number): void => {
  const roll = Math.sin(n * 1.57) * 0.7;
  s.part((p) =>
    p
      .poly(
        [
          [0, 19],
          [3, 13 + roll * 0.4],
          [7, 7],
          [11.4, 3 + roll],
          [16, 3.4],
          [18.6, 6.6 + roll],
          [17.6, 9],
          [15.6, 7.2],
          [13, 7.6],
          [12.6, 11],
          [15, 15.4],
          [19, 19],
        ],
        R.teal,
      )
      .shade(R.teal, (x, y) => Math.sin((x - y * 0.6) * 1.5 + n * 1.57) * 0.9),
  );
  // Foam: along the crest, where it falls, and at the foot.
  for (const [x, y, r] of [
    [9.6, 4.6, 1.3],
    [12.4, 3 + roll, 1.7],
    [15.4, 3.2, 1.6],
    [18, 6.2 + roll, 1.5],
    [17.4, 9.4 + roll, 1],
    [3, 18.4, 1.6],
    [15.6, 18, 1.7],
    [18, 18.8, 1.2],
  ] as const)
    s.ball(x, y, r, r * 0.85, R.ice, 0.3);
  s.rect(18.6, 12 + roll * 2, 0.5, 1, WHITE).rect(16.6, 12.6 - roll, 0.5, 0.5, WHITE);
};
const lamp = (s: Surface, n: number): void => {
  // The light first, then the dark it comes out of.
  const pulse = 1 + Math.sin(n * 1.57) * 0.14;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + n * 0.35;
    let [x, y] = [10 + Math.cos(a) * 5, 10 + Math.sin(a) * 5];
    for (let k = 0; k < 3; k++) {
      const [u, v] = [x + Math.cos(a + (k % 2 ? 0.9 : -0.9)) * 1.6, y + Math.sin(a + (k % 2 ? 0.9 : -0.9)) * 1.6];
      s.line(x, y, u, v, k === 2 ? R.blue[4] : R.blue[3], 0.5);
      [x, y] = [u, v];
    }
  }
  s.part((p) => p.ball(10, 10, 5.2, 5.2, R.night, 0.1));
  s.ball(10, 10, 3.8 * pulse, 3.8 * pulse, glow(R.blue[2]))
    .ball(10, 10, 2.8 * pulse, 2.8 * pulse, glow(R.blue[4]))
    .ball(10, 10, 1.6, 1.6, glow(R.gold[4]));
  s.rect(9, 8.6, 1, 0.5, WHITE);
};
const icicle = (s: Surface, n: number): void => {
  s.part((p) =>
    p.poly(
      [
        [1, 9],
        [6, 6.8],
        [19, 10],
        [6, 13.2],
        [1, 11.4],
        [3, 10.2],
      ],
      R.ice,
    ),
  );
  s.poly(
    [
      [4, 9.6],
      [7, 8],
      [17, 10],
      [7, 10.2],
    ],
    WHITE,
  ).line(5, 11.4, 13, 10.6, R.ice[1], 0.5);
  const at = 4 + n * 4;
  s.rect(at, 9, 0.5, 2, WHITE).rect(at - 0.5, 9.75, 1.5, 0.5, WHITE);
  for (let i = 0; i < 4; i++) s.rect(1 + ((i * 5 + n * 3) % 9), 6 + ((i * 7 + n) % 9), 0.5, 0.5, R.ice[4]);
};
const bell = (s: Surface, n: number): void => {
  const tilt = [-0.16, 0, 0.16, 0][n] as number;
  const at = (points: readonly Point[]): Point[] => placed(points, 10, 2, tilt);
  const [cx, cy] = at([[Math.sin(tilt * 5) * 2.4, 16]])[0] as Point;
  s.part((p) => p.ball(cx, cy, 1.7, 1.7, R.gold));
  s.part((p) =>
    p
      .poly(
        at([
          [-1.6, 0],
          [1.6, 0],
          [4, 2.6],
          [4.8, 8],
          [6, 12],
          [8, 14.6],
          [-8, 14.6],
          [-6, 12],
          [-4.8, 8],
          [-4, 2.6],
        ]),
        R.moon,
      )
      .shade(R.moon, (x) => Math.cos((x - 8) * 0.55) * 1.2),
  );
  const [ax, ay] = at([[-6.6, 12.4]])[0] as Point;
  const [bx, by] = at([[6.4, 12.4]])[0] as Point;
  s.line(ax, ay, bx, by, R.star[2], 0.5);
  const [hx, hy] = at([[-3, 4]])[0] as Point;
  s.line(hx, hy, hx - 1, hy + 5, WHITE, 0.5);
};
const spark = (s: Surface, n: number): void => {
  star(s, 10, 10, n % 2 ? 4 : 5.4, 1.4, R.gold[3], n * 0.4);
  star(s, 10, 10, n % 2 ? 2.6 : 3.4, 1, WHITE, n * 0.4);
};

// ---- What happens where it lands: forty units square, six frames, each spell in its own way

const [WIDE, MIDDLE] = [40, 20];
type Scene = (s: Surface, t: number, n: number) => void;
const landing = (draw: Scene): Surface[] => frames(WIDE, WIDE, 6, (s, n) => draw(s, n / 5, n));
const easeOut = (t: number): number => 1 - (1 - t) ** 2.4;
/** Pieces thrown out of the middle: how many, how far, and pulled down by how much. */
const thrown = (
  count: number,
  far: number,
  fall: number,
  t: number,
  each: (x: number, y: number, angle: number, size: number, i: number) => void,
): void => {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + (hash(i, count, 5) - 0.5) * 0.8;
    const d = 2 + easeOut(t) * far * (0.65 + hash(i, count, 6) * 0.5);
    each(MIDDLE + Math.cos(a) * d, MIDDLE + Math.sin(a) * d * 0.85 + t * t * fall, a, 0.75 + hash(i, count, 7) * 0.5, i);
  }
};
const flash = (s: Surface, n: number, long: number, colour: number, hot = WHITE): void => {
  if (n > 1) return;
  star(s, MIDDLE, MIDDLE, long * (n ? 1 : 0.62), long * 0.24, colour, n * 0.4);
  star(s, MIDDLE, MIDDLE, long * (n ? 0.5 : 0.42), long * 0.2, hot, n * 0.4);
};
/** A ring lying on the ground, thinner as it widens. */
const ripple = (s: Surface, y: number, radius: number, thick: number, colour: number, flat = 0.32): void => {
  if (thick <= 0) return;
  s.dots((px, py) => {
    const d = Math.hypot((px + 0.5) / FINE - MIDDLE, ((py + 0.5) / FINE - y) / flat);
    return Math.abs(d - radius) < thick ? colour : undefined;
  });
};
const cloud = (s: Surface, ramp: Ramp, t: number, count: number, far: number, big: number, rise: number): void => {
  s.part((p) => {
    thrown(count, far, 0, t, (x, y, _, size, i) => {
      const r = big * size * (t < 0.35 ? 0.6 + t * 1.3 : 1.15 - (t - 0.35) * 1.5);
      if (r > 0.6) p.ball(x, y - t * rise * (0.6 + (i % 3) * 0.3), r, r * 0.92, ramp, 0.25);
    });
    if (t < 0.45) p.ball(MIDDLE, MIDDLE - t * rise * 0.6, big * 1.3, big * 1.2, ramp, 0.3);
  });
};
const LEAF: readonly Point[] = [
  [-2.8, 0],
  [0, -1.3],
  [3.2, 0],
  [0, 1.3],
];
const SHARD: readonly Point[] = [
  [-3, -1.3],
  [6, 0],
  [-3, 1.3],
];

const LANDINGS: readonly Surface[][] = [
  // Spark: hardly worth mentioning.
  landing((s, t, n) => {
    flash(s, n, 7, R.gold[3]);
    if (n && n < 5) thrown(5, 8, 2, t, (x, y, a) => star(s, x, y, 2 * (1 - t), 0.6, R.gold[4], a));
  }),
  // Thistledown: leaves first, and then the fluff takes its time.
  landing((s, t, n) => {
    flash(s, n, 9, R.leaf[4]);
    if (n && n < 5)
      s.part((p) =>
        thrown(
          9,
          14,
          3,
          t,
          (x, y, a, size) => void p.poly(placed(LEAF, x, y, a + t * 4, size * (1.3 - t)), hash(x, y, 1) > 0.5 ? R.leaf[3] : R.leaf[2]),
        ),
      );
    if (n > 1)
      thrown(8, 11, -5, t, (x, y) => {
        s.rect(x - 1, y, 2.5, 0.5, R.cream[4])
          .rect(x, y - 1, 0.5, 2.5, R.cream[4])
          .rect(x, y, 0.5, 0.5, R.pink[2]);
      });
  }),
  // Skipping Stone: a splash, higher than one would think.
  landing((s, t, n) => {
    ripple(s, 31, 4 + easeOut(t) * 13, 1.5 * (1 - t), R.blue[4]);
    if (n > 1) ripple(s, 31, 2 + easeOut(t - 0.2) * 9, 1 - t, R.blue[3]);
    flash(s, n, 7, R.blue[4]);
    if (n < 5)
      s.part((p) => {
        for (let i = -3; i <= 3; i++) {
          const up = Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) * (15 - Math.abs(i) * 2.6);
          const x = MIDDLE + i * (1.6 + t * 3);
          if (t < 0.6)
            p.poly(
              [
                [x - 1.6, 30],
                [x + i * 0.5, 30 - up],
                [x + 1.6, 30],
              ],
              R.blue[2],
            );
          p.ball(x + i * 0.6, 30 - up, 1.7 - t * 0.7, 2 - t * 0.8, R.blue, 0.2);
        }
      });
  }),
  // Gloam Moths: gone again, in all directions.
  landing((s, t, n) => {
    flash(s, n, 9, R.violet[3], R.gold[4]);
    if (n)
      s.part((p) =>
        thrown(6, 15, -4, t, (x, y, _, size, i) => {
          const up = Math.abs(Math.sin(n * 1.6 + i)) * 2.6 + 0.4;
          const k = size * (1.25 - t * 0.6);
          p.poly(
            [
              [x, y],
              [x - 3 * k, y - up * k],
              [x - 1.4 * k, y + 0.8],
            ],
            R.violet[3],
          )
            .poly(
              [
                [x, y],
                [x + 3 * k, y - up * k],
                [x + 1.4 * k, y + 0.8],
              ],
              R.violet[2],
            )
            .rect(x - 0.25, y - 0.5, 0.5, 1.5, R.cream[4]);
        }),
      );
  }),
  // Rootgrasp: the roots are drawn by themselves; this is the earth they throw up.
  landing((s, t, n) => {
    if (n < 5)
      s.part((p) =>
        thrown(
          10,
          13,
          16,
          t,
          (x, y, a, size) => void p.ball(x, y + 6, 1.7 * size * (1.2 - t), 1.4 * size * (1.2 - t), a > 3 ? R.wood : R.bark),
        ),
      );
    thrown(6, 12, 6, t, (x, y, a, size) => void (n && s.poly(placed(LEAF, x, y, a + t * 5, size * (1 - t)), R.moss[3])));
  }),
  // Scald: a cloud that comes out all at once.
  landing((s, t, n) => {
    cloud(s, R.pewter, t, 9, 11, 5, 9);
    if (n < 3)
      s.line(MIDDLE - 9 - n * 2, MIDDLE + 5, MIDDLE - 14 - n * 2, MIDDLE + 7, R.copper[4], 0.5).line(
        MIDDLE + 9 + n * 2,
        MIDDLE + 5,
        MIDDLE + 14 + n * 2,
        MIDDLE + 7,
        R.copper[4],
        0.5,
      );
  }),
  // Cinderbolt: what one expects, and then smoke.
  landing((s, t, n) => {
    if (n > 1) cloud(s, R.bark, t, 8, 10, 4.4, 10);
    if (n < 4) {
      const r = [7, 12, 11, 7][n] as number;
      const spikes = Array.from({ length: 20 }, (_, i): Point => {
        const a = (i / 20) * TAU + n;
        const d = r * (i % 2 ? 0.72 : 0.95 + hash(i, n, 9) * 0.3);
        return [MIDDLE + Math.cos(a) * d, MIDDLE + Math.sin(a) * d];
      });
      s.part((p) => p.poly(spikes, n > 2 ? R.red[1] : R.red[2]));
      s.ball(MIDDLE, MIDDLE, r * 0.74, r * 0.72, glow(R.autumn[3])).ball(MIDDLE, MIDDLE - 0.5, r * 0.52, r * 0.5, glow(R.gold[3]));
      if (n < 3) s.ball(MIDDLE, MIDDLE - 1, r * 0.3, r * 0.28, glow(n ? R.gold[4] : WHITE));
    }
    if (n) thrown(9, 17, 7, t, (x, y, _, size) => void s.rect(x, y, size * (1.4 - t), size * (1.4 - t), t < 0.6 ? R.gold[4] : R.autumn[2]));
  }),
  // Undertow: the wave breaks.
  landing((s, t, n) => {
    ripple(s, 32, 6 + easeOut(t) * 13, 2 * (1 - t), R.ice[3]);
    if (n < 5)
      s.part((p) => {
        for (let i = -4; i <= 4; i++) {
          const up = Math.sin(Math.min(1, t * 1.15 + 0.2) * Math.PI) * (17 - Math.abs(i) * 2.4 + hash(i, 1, 4) * 3);
          const x = MIDDLE + i * (2.4 + t * 1.8);
          p.poly(
            [
              [x - 2.6, 32],
              [x + i * 0.4, 32 - up],
              [x + 2.6, 32],
            ],
            R.teal[i % 2 ? 2 : 1],
          );
        }
      });
    if (n < 5) thrown(11, 14, 12, t, (x, y, _, size) => void s.ball(x, y, 1.6 * size * (1.2 - t), 1.4 * size * (1.2 - t), R.ice, 0.3));
  }),
  // Deeplight: it finds every way out at once.
  landing((s, t, n) => {
    if (n < 5)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + n * 0.5;
        let [x, y] = [MIDDLE, MIDDLE];
        const steps = Math.min(5, n + 2);
        for (let k = 0; k < steps; k++) {
          const b = a + (hash(i, k, n) - 0.5) * 1.7;
          const [u, v] = [x + Math.cos(b) * 3.4, y + Math.sin(b) * 3.1];
          if (k >= n - 1) s.line(x, y, u, v, R.blue[3], n < 3 ? 1 : 0.5).line(x, y, u, v, n < 3 ? WHITE : R.blue[4], 0.5);
          [x, y] = [u, v];
        }
        if (n > 1) star(s, x, y, 2.4 * (1 - t), 0.7, R.gold[4], a);
      }
    if (n < 4)
      s.ball(MIDDLE, MIDDLE, 5 * (1 - t), 5 * (1 - t), glow(R.blue[4])).ball(MIDDLE, MIDDLE, 3 * (1 - t), 3 * (1 - t), glow(R.gold[4]));
  }),
  // Icicle: it does not melt, it breaks.
  landing((s, t, n) => {
    if (n < 3)
      s.part((p) => {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + 0.3;
          p.poly(
            placed(
              [
                [0, -1.8],
                [(i % 2 ? 9 : 14) * (0.7 + n * 0.22), 0],
                [0, 1.8],
              ],
              MIDDLE,
              MIDDLE,
              a,
            ),
            i % 2 ? R.ice[2] : R.ice[3],
          );
        }
        p.ball(MIDDLE, MIDDLE, 3, 3, R.ice, 0.4);
      });
    if (n > 1 && n < 5)
      s.part((p) =>
        thrown(
          10,
          17,
          6,
          t,
          (x, y, a, size) => void p.poly(placed(SHARD, x, y, a + t, size * (1.15 - t)), hash(x, y, 2) > 0.4 ? R.ice[3] : R.ice[2]),
        ),
      );
    if (n > 1) thrown(9, 12, 3, t, (x, y) => void s.rect(x, y, 0.5, 0.5, WHITE).rect(x + 1, y - 1, 0.5, 0.5, R.ice[3]));
  }),
  // Last Bell: rings, and nothing in between.
  landing((s, t, n) => {
    flash(s, n, 12, R.moon[3], R.gold[4]);
    for (let r = 0; r < 3; r++) {
      const at = t - r * 0.16;
      if (at > 0) ripple(s, MIDDLE, 3 + easeOut(at) * 16, 1.5 * (1 - at) - 0.25, [R.moon[4], R.gold[3], R.moon[3]][r] as number, 0.9);
    }
    if (n > 1) thrown(8, 15, 0, t, (x, y, a) => star(s, x, y, 2.8 * (1.1 - t), 0.8, R.gold[4], a));
  }),
];

// ---- Signs: the thing itself on a small square

const sign = (draw: (s: Surface, n: number) => void, ramp: Ramp, n = 0): Surface =>
  icon((s) => {
    // Three quarters of the size, on the same pixels as everything else.
    const at = new Surface(20, 20, 1.5);
    draw(at, n);
    const step = FINE / s.k;
    s.dots((x, y) => at.at(x * step - 1, y * step - 1) || undefined);
    for (const [x, y] of [
      [1, 2],
      [14, 1],
      [14, 14],
      [1, 13],
    ] as const)
      if (!(s.get(x, y) & 255)) s.rect(x, y, 0.5, 0.5, ramp[4]);
  });

const SPELLS: readonly { fly: (s: Surface, n: number) => void; ramp: Ramp; sign?: number }[] = [
  { fly: spark, ramp: R.gold },
  { fly: seed, ramp: R.pink },
  { fly: drop, ramp: R.blue },
  { fly: moth, ramp: R.violet },
  { fly: root, ramp: R.moss, sign: 3 },
  { fly: steam, ramp: R.pewter },
  { fly: fire, ramp: R.autumn },
  { fly: wave, ramp: R.teal },
  { fly: lamp, ramp: R.blue },
  { fly: icicle, ramp: R.ice },
  { fly: bell, ramp: R.moon, sign: 1 },
];
export const spells: Record<string, Surface | Surface[]> = Object.fromEntries(
  SPELLS.flatMap(({ fly, ramp, sign: n }, i) => [
    [`cast-${i}`, sign(fly, ramp, n)],
    [`bolt-${i}`, frames(20, 20, 4, fly)],
    [`burst-${i}`, LANDINGS[i] as Surface[]],
  ]),
);
