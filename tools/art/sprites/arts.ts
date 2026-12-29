/** Signs for what each weapon can do besides hitting. */
import { R, type Ramp, WHITE } from '../palette.ts';
import { icon, type Surface } from '../surface.ts';

type Point = readonly [number, number];
const flat = (c: number): Ramp => [c, c, c, c, c];
/** A sickle of light: outer and inner arc between two angles, in degrees. */
const crescent = (s: Surface, x: number, y: number, r: number, from: number, to: number, thick: number, colour: number): void => {
  const at = (d: number, radius: number): Point => [x + Math.cos((d * Math.PI) / 180) * radius, y + Math.sin((d * Math.PI) / 180) * radius];
  const steps = 14;
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) points.push(at(from + ((to - from) * i) / steps, r));
  for (let i = steps; i >= 0; i--) points.push(at(from + ((to - from) * i) / steps, r - thick * Math.sin((i / steps) * Math.PI)));
  s.poly(points, colour);
};
const swoosh = (s: Surface, x: number, y: number, r: number, from: number, to: number, ramp: Ramp = R.ice): void => {
  s.part((p) => crescent(p, x, y, r, from, to, 4.4, ramp[2]));
  crescent(s, x, y, r - 0.6, from + 8, to - 8, 2.4, WHITE);
};
const blade = (s: Surface, x0: number, y0: number, x1: number, y1: number, w = 2): void => {
  s.part((p) => p.line(x0, y0, x1, y1, R.iron[3], w)).line(x0, y0, x1, y1, WHITE, 0.5);
};
const burst = (s: Surface, x: number, y: number, r: number, ramp: Ramp = R.gold): void => {
  const points = (size: number): Point[] =>
    Array.from({ length: 16 }, (_, i): Point => {
      const d = i % 2 ? size * 0.5 : size;
      return [x + Math.cos((i / 16) * Math.PI * 2) * d, y + Math.sin((i / 16) * Math.PI * 2) * d];
    });
  s.part((p) => p.poly(points(r), ramp[3]));
  s.poly(points(r * 0.55), WHITE);
};
const axeHead = (s: Surface, x: number, y: number, k = 1): void => {
  s.part((p) =>
    p.poly(
      [
        [x, y],
        [x + 5 * k, y - 2.4 * k],
        [x + 7 * k, y + 2 * k],
        [x + 5 * k, y + 6.4 * k],
        [x, y + 4 * k],
      ],
      R.iron,
    ),
  ).line(x + 5.4 * k, y - 1.4 * k, x + 6 * k, y + 5 * k, WHITE, 0.5);
};
const hammerHead = (s: Surface, x: number, y: number): void => {
  s.part((p) => p.box(x, y, 9, 5.4, R.iron)).rect(x + 1, y + 1, 4, 0.5, WHITE);
};
const dizzy = (s: Surface, list: readonly Point[]): void => {
  for (const [x, y] of list) s.rect(x - 1, y, 2.5, 0.5, R.gold[4]).rect(x, y - 1, 0.5, 2.5, R.gold[4]);
};

export const arts: Record<string, Surface> = {
  'art-breath': icon((s) => {
    s.part((p) => p.ball(8, 9.4, 5.6, 5.2, R.leaf, 0.15));
    s.poly(
      [
        [8, 12.6],
        [4.6, 9.4],
        [4.6, 7.4],
        [6.4, 6.6],
        [8, 8],
        [9.6, 6.6],
        [11.4, 7.4],
        [11.4, 9.4],
      ],
      WHITE,
    );
    for (const [x, y, w] of [
      [1, 3, 6],
      [8, 1.4, 6],
      [2, 14.6, 5],
    ] as const)
      s.line(x, y, x + w, y, R.leaf[4], 0.5).line(x + w, y, x + w + 0.5, y + 1, R.leaf[4], 0.5);
  }),
  'art-sword-strong': icon((s) => {
    swoosh(s, 1, 15, 14.6, -84, -8);
    swoosh(s, 15, 15, 14.6, -172, -96);
    burst(s, 8, 6.4, 3.4);
  }),
  'art-sword-finale': icon((s) => {
    for (const [x, h] of [
      [3, 5],
      [12.6, 6],
      [5.4, 3],
    ] as const)
      s.line(x, 0.5, x, h, R.ice[3], 0.5);
    s.part((p) =>
      p.poly(
        [
          [8, 12.4],
          [6, 9.6],
          [6, 2.6],
          [10, 2.6],
          [10, 9.6],
        ],
        R.iron,
      ),
    ).line(7.5, 3.4, 7.5, 10.4, WHITE, 0.5);
    s.part((p) => p.rect(4, 2, 8, 1.6, R.gold[2]).rect(7, 0, 2, 2, R.wood[2]));
    s.part((p) =>
      p.poly(
        [
          [1, 15.4],
          [4.6, 11.6],
          [6, 13.6],
          [8, 11.6],
          [10, 13.6],
          [11.4, 11.6],
          [15, 15.4],
        ],
        R.gold,
      ),
    );
  }),
  'art-axe-quick': icon((s) => {
    swoosh(s, 8, 4, 10.4, 8, 172, R.copper);
    s.part((p) => p.line(2, 2, 9, 8, R.wood[2], 1.5));
    axeHead(s, 8, 6);
  }),
  'art-axe-strong': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [1, 8],
          [6.6, 7],
          [5.4, 15],
          [1, 14.4],
        ],
        R.wood,
      ),
    ).part((p) =>
      p.poly(
        [
          [15, 8],
          [9.4, 7],
          [10.6, 15],
          [15, 14.4],
        ],
        R.wood,
      ),
    );
    s.ball(3.6, 7.8, 2.2, 0.9, flat(R.wood[4])).ball(12.4, 7.8, 2.2, 0.9, flat(R.wood[4]));
    s.part((p) =>
      p.poly(
        [
          [4.6, 1],
          [11.4, 1],
          [9.4, 7],
          [8, 9.8],
          [6.6, 7],
        ],
        R.iron,
      ),
    ).line(8, 2, 8, 8, WHITE, 0.5);
    for (const [x, y] of [
      [7, 11.4],
      [9, 13],
      [8, 14.6],
    ] as const)
      s.rect(x, y, 1, 0.5, R.red[3]);
  }),
  'art-axe-finale': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [1, 14],
          [2.6, 15.4],
          [10.4, 7],
          [8.8, 5.6],
        ],
        R.bark,
      ),
    );
    s.part((p) => p.ball(11, 4.6, 4.6, 4.2, R.leaf)).part((p) => p.ball(7.6, 3.6, 2.8, 2.6, R.leaf));
    s.line(13.4, 10, 15, 11.6, R.cream[4], 0.5).line(11.6, 11, 12.6, 13, R.cream[4], 0.5);
    s.part((p) =>
      p.poly(
        [
          [5, 15.4],
          [7, 13],
          [9, 15.4],
        ],
        R.cream[2],
      ),
    );
  }),
  'art-hammer-quick': icon((s) => {
    s.part((p) => p.rect(9, 1, 6, 14, R.wood[2]).rect(9, 1, 1, 14, R.wood[3])).rect(11, 7, 1.5, 1.5, R.gold[3]);
    s.part((p) => p.line(1, 14, 4, 8, R.wood[3], 1.5));
    s.part((p) => p.box(1, 3.6, 6, 5, R.iron));
    dizzy(s, [
      [8, 3],
      [8.6, 10.4],
      [6.6, 12],
    ]);
  }),
  'art-hammer-strong': icon((s) => {
    s.part((p) => p.rect(7.25, 5, 1.5, 6, R.wood[3]));
    hammerHead(s, 3.5, 7.6);
    s.part((p) =>
      p.poly(
        [
          [0, 13],
          [16, 13],
          [16, 16],
          [0, 16],
        ],
        R.bark,
      ),
    );
    s.line(8, 13, 6, 15.6, R.bark[0], 0.5).line(8, 13, 11, 15.6, R.bark[0], 0.5).line(4, 13, 2.4, 15, R.bark[0], 0.5);
    for (const [x, y] of [
      [1, 9],
      [13.4, 8.4],
      [14.4, 11],
      [0.6, 11.4],
    ] as const)
      s.part((p) => p.ball(x + 0.8, y, 1.2, 1.1, R.stone));
    s.line(4, 3, 4, 6, R.cream[4], 0.5).line(11.6, 3, 11.6, 6, R.cream[4], 0.5);
  }),
  'art-hammer-finale': icon((s) => {
    for (const x of [4, 8, 11.6]) s.line(x, 0.5, x, 3, R.cream[4], 0.5);
    s.part((p) =>
      p.poly(
        [
          [1, 4.4],
          [14, 4],
          [14, 6.6],
          [10.4, 8],
          [10, 10],
          [12, 12],
          [4, 12],
          [6, 10],
          [5.4, 8],
          [3, 7],
        ],
        R.iron,
      ),
    );
    s.rect(4, 4.75, 8, 0.5, WHITE);
    s.part((p) =>
      p.poly(
        [
          [1, 15.6],
          [4, 13],
          [8, 14.4],
          [12, 13],
          [15, 15.6],
        ],
        R.gold,
      ),
    );
  }),
  'art-spear-quick': icon((s) => {
    s.part((p) => p.line(0, 7.5, 9, 7.5, R.wood[3], 1.5));
    s.part((p) =>
      p.poly(
        [
          [8, 4.6],
          [15.6, 8],
          [8, 11.6],
          [9.4, 8],
        ],
        R.iron,
      ),
    ).line(9.6, 7.4, 13.6, 7.8, WHITE, 0.5);
    s.line(1, 4, 7, 4, R.ice[3], 0.5).line(1, 12, 7, 12, R.ice[3], 0.5).line(3, 2, 6, 2, R.ice[2], 0.5).line(3, 14, 6, 14, R.ice[2], 0.5);
  }),
  'art-spear-strong': icon((s) => {
    for (const [y, x] of [
      [2.4, 2],
      [6, 5],
      [9.6, 3],
      [13, 6],
    ] as const) {
      s.line(0, y, x + 3, y, R.wood[3], 0.5);
      s.part((p) =>
        p.poly(
          [
            [x + 2.4, y - 1.6],
            [x + 9, y],
            [x + 2.4, y + 1.7],
          ],
          R.iron,
        ),
      );
    }
  }),
  'art-spear-finale': icon((s) => {
    s.part((p) =>
      p.poly(
        [
          [10, 0],
          [4, 7],
          [7.4, 7],
          [4.4, 13.4],
          [12.4, 5.4],
          [8.8, 5.4],
          [13, 0],
        ],
        R.gold,
      ),
    );
    s.poly(
      [
        [10.2, 1],
        [6, 6.2],
        [8.6, 6.2],
        [7, 9.4],
        [10.6, 6.2],
        [7.6, 6],
      ],
      WHITE,
    );
    s.part((p) => p.ball(6, 14.4, 5.4, 1.4, R.ice));
  }),
  'art-dagger-quick': icon((s) => {
    for (const [x, y] of [
      [1, 5],
      [4.4, 9],
      [7.4, 3.4],
      [10, 8.4],
    ] as const) {
      s.part((p) => p.line(x, y + 4, x + 4.4, y - 1, R.red[2], 1)).line(x + 0.5, y + 3.5, x + 4, y - 0.5, WHITE, 0.5);
    }
  }),
  'art-dagger-strong': icon((s) => {
    s.part((p) => p.ball(4, 11, 3.6, 3.2, R.slate).ball(8, 12.6, 3.4, 2.8, R.slate).ball(3, 6.6, 2.4, 2.2, R.slate));
    blade(s, 7.4, 8.6, 14, 1.4, 1.5);
    s.part((p) => p.line(5.4, 7, 9, 10.6, R.gold[2], 1).line(4.6, 11.4, 6.6, 9.4, R.wood[2], 1.5));
  }),
  'art-dagger-finale': icon((s) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.2;
      const [x, y] = [8 + Math.cos(a * 2.1) * 2.6, 8 + Math.sin(a * 1.7) * 2.6];
      s.line(x - Math.cos(a) * 6.4, y - Math.sin(a) * 6.4, x + Math.cos(a) * 6.4, y + Math.sin(a) * 6.4, i % 3 ? WHITE : R.red[3], 0.5);
    }
    burst(s, 8, 8, 3.2, R.red);
  }),
  'art-staff-shield': icon((s) => {
    s.part((p) => p.ball(8, 8, 7, 7, R.blue, 0.1));
    s.ball(8, 8, 5.6, 5.6, flat(R.blue[1])).ball(8, 8.4, 4.8, 4.8, flat(R.blue[2]));
    s.line(4, 6, 6, 3.6, WHITE, 1).rect(3.6, 7.4, 0.5, 1, WHITE).ball(10.6, 11, 1.4, 1, flat(R.blue[3]));
  }),
  'art-staff-quick': icon((s) => {
    s.dots((px, py) => {
      const d = Math.hypot((px + 0.5) / s.k - 8, ((py + 0.5) / s.k - 8.6) * 1.35);
      return d > 5.6 && d < 7.6 ? (d > 6.2 && d < 7 ? WHITE : R.gold[3]) : undefined;
    });
    s.outline();
    burst(s, 8, 8.6, 3.2);
    for (const [x, y, u, v] of [
      [8, 2.4, 8, 0.6],
      [2, 4, 0.8, 2.8],
      [14, 4, 15.2, 2.8],
    ] as const)
      s.line(x, y, u, v, R.gold[4], 0.5);
  }),
};
