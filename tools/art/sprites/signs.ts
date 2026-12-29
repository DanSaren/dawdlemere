import { type Colour, INK, R, type Ramp, WHITE } from '../palette.ts';
import { icon, type Surface, sprite } from '../surface.ts';

const flat = (c: Colour): Ramp => [c, c, c, c, c];

/** Icons for skills, for the pages of the interface, and for the map. */
export const newSigns: Record<string, Surface> = {
  'skill-magic': icon((s) => {
    s.line(7, 7, 1, 14, R.wood[3]).line(8, 7, 2, 14, R.wood[1]);
    s.part((p) =>
      p.poly(
        [
          [10, 0],
          [11.6, 4],
          [16, 5],
          [12, 7.4],
          [12.4, 12],
          [9, 9],
          [5, 10],
          [7, 6],
          [5, 2],
          [8.6, 3],
        ],
        R.violet,
      ),
    );
    s.rect(10, 5, 1, 1, WHITE).set(2, 4, R.violet[4]).set(3, 7, R.gold[4]).set(14, 13, R.gold[4]);
  }),
  'skill-farm': icon((s) => {
    s.part((p) => p.ball(8, 14, 7, 3, R.wood));
    s.line(8, 12, 8, 6, R.leaf[2], 1).line(7, 12, 7, 6, R.leaf[1]);
    s.part((p) => p.ball(4.5, 5, 3.6, 2.4, R.leaf).ball(11.5, 3.5, 3.6, 2.6, R.leaf));
  }),
  'skill-brew': icon((s) => {
    s.part((p) => p.rect(6, 1, 4, 6, R.ice[2]).rect(6, 1, 1, 6, R.ice[4]).ball(8, 10.5, 5.6, 4.8, R.ice));
    s.fill((x, y) =>
      Math.hypot((x + 0.5 - 8) / 4.6, (y + 0.5 - 10.5) / 3.8) < 1 && y > 8
        ? y === 9
          ? R.mint[4]
          : x < 7
            ? R.mint[3]
            : R.mint[2]
        : undefined,
    );
    s.rect(5, 0, 6, 1, R.wood[3]).set(7, 11, R.mint[4]).set(9, 12, R.mint[4]).set(8, 6, R.mint[3]);
  }),
  'skill-hunt': icon((s) => {
    s.part((p) => p.ball(8, 6.5, 6, 5.6, R.bone).rect(5, 10, 6, 4, R.bone[2]).rect(5, 10, 2, 4, R.bone[3]));
    s.rect(4, 6, 3, 3, INK)
      .rect(9, 6, 3, 3, INK)
      .set(8, 9, INK)
      .set(7, 9, INK)
      .line(6, 12, 6, 13, INK)
      .line(8, 12, 8, 13, INK)
      .line(10, 12, 10, 13, INK);
    s.set(4, 6, R.red[3]).set(9, 6, R.red[3]);
  }),
  pipe: icon((s) => {
    for (let i = 0; i < 5; i++) s.part((p) => p.rect(1 + i * 3, 2, 2, 12 - i * 2, R.gold[2]).rect(1 + i * 3, 2, 1, 12 - i * 2, R.gold[4]));
    s.rect(1, 5, 14, 2, R.red[2]).rect(1, 5, 14, 1, R.red[3]);
  }),
  xmark: icon((s) => s.line(3, 3, 11, 11, R.red[2], 2).line(11, 3, 3, 11, R.red[2], 2).line(3, 3, 11, 11, R.red[3])),
  crown: icon((s) =>
    s
      .poly(
        [
          [1, 3],
          [5, 8],
          [8, 1],
          [11, 8],
          [15, 3],
          [13, 14],
          [3, 14],
        ],
        R.gold,
      )
      .rect(3, 12, 10, 2, R.gold[1])
      .rect(7, 9, 2, 2, R.red[3])
      .set(1, 3, R.gold[4])
      .set(14, 3, R.gold[4]),
  ),
  pack: icon((s) => {
    s.line(5, 3, 5, 1, R.wood[1]).rect(5, 0, 6, 1, R.wood[2]).line(10, 3, 10, 1, R.wood[1]);
    s.part((p) => p.ball(8, 9, 6.4, 7, R.copper).rect(2, 9, 12, 6, R.copper[2]).rect(12, 9, 2, 6, R.copper[1]));
    s.part((p) => p.rect(4, 9, 8, 6, R.wood[3]).rect(4, 9, 8, 1, R.wood[4]));
    s.rect(3, 6, 10, 2, R.wood[1]).rect(7, 6, 2, 4, R.gold[3]);
  }),
  hand: icon((s) =>
    s.part((p) =>
      p
        .rect(6, 1, 2, 8, R.cream[3])
        .rect(8, 5, 2, 4, R.cream[3])
        .rect(10, 5, 2, 4, R.cream[2])
        .rect(12, 6, 2, 5, R.cream[2])
        .rect(4, 8, 9, 5, R.cream[3])
        .rect(2, 7, 3, 3, R.cream[3])
        .rect(5, 12, 7, 3, R.red[2]),
    ),
  ),
  arrow: icon((s) =>
    s.poly(
      [
        [8, 2],
        [14, 9],
        [10, 9],
        [10, 14],
        [6, 14],
        [6, 9],
        [2, 9],
      ],
      R.leaf,
    ),
  ),
  gem: icon((s) =>
    s
      .poly(
        [
          [4, 3],
          [12, 3],
          [15, 7],
          [8, 15],
          [1, 7],
        ],
        R.blue,
      )
      .poly(
        [
          [4, 3],
          [8, 3],
          [6, 7],
          [1, 7],
        ],
        R.blue[4],
      )
      .line(1, 7, 14, 7, R.blue[1]),
  ),
  // ---- Marks on the map, drawn for the size of the map
  'node-field': sprite(13, 13, (s) => s.ball(6.5, 6.5, 6, 6, R.cream).ball(6.5, 6.5, 3.6, 3.6, flat(R.cream[2]))),
  'node-dungeon': sprite(17, 16, (s) => {
    s.part((p) =>
      p.rect(1, 5, 15, 11, R.stone[2]).rect(1, 5, 3, 11, R.stone[3]).rect(13, 5, 3, 11, R.stone[1]).ball(8.5, 6, 7.5, 5.4, R.stone),
    );
    s.part((p) => p.ball(8.5, 10, 4, 5, flat(INK)).rect(5, 10, 7, 6, INK), false);
    s.set(7, 10, R.red[3]).set(10, 10, R.red[3]);
  }),
  'node-work': sprite(17, 16, (s) => {
    s.part((p) => p.rect(7, 8, 3, 7, R.wood[2]).rect(7, 8, 1, 7, R.wood[3]));
    s.part((p) => p.ball(8.5, 5.5, 7, 5.4, R.leaf));
    s.part((p) => p.ball(13, 12.5, 3.4, 3, R.stone));
  }),
  'node-village': sprite(26, 20, (s) => {
    for (const [x, y, r] of [
      [0, 7, R.red],
      [14, 8, R.blue],
      [7, 1, R.gold],
    ] as const) {
      s.part((p) =>
        p
          .rect(x + 1, y + 5, 10, 7, R.cream[2])
          .rect(x + 1, y + 5, 2, 7, R.cream[3])
          .rect(x + 5, y + 8, 3, 4, R.wood[1]),
      );
      s.part((p) =>
        p.poly(
          [
            [x + 6, y - 1],
            [x + 12, y + 6],
            [x, y + 6],
          ],
          r,
        ),
      );
    }
  }),
  'node-farm': sprite(20, 14, (s) => {
    s.part((p) =>
      p.poly(
        [
          [4, 2],
          [16, 2],
          [20, 13],
          [0, 13],
        ],
        R.wood[1],
      ),
    );
    for (let y = 4; y < 12; y += 3)
      for (let x = 4; x < 17; x += 4)
        s.set(x, y, R.leaf[3])
          .set(x + 1, y - 1, R.leaf[4])
          .set(x, y + 1, R.leaf[2]);
  }),
  'node-forge': sprite(18, 17, (s) => {
    s.part((p) => p.rect(12, 0, 4, 8, R.stone[2]).rect(12, 0, 1, 8, R.stone[3]));
    s.part((p) => p.rect(2, 7, 14, 10, R.stone[2]).rect(2, 7, 2, 10, R.stone[3]));
    s.part((p) =>
      p.poly(
        [
          [9, 1],
          [18, 8],
          [0, 8],
        ],
        R.slate,
      ),
    );
    s.ball(9, 14, 3, 3.4, flat(R.copper[3])).ball(9, 15, 1.6, 2, flat(R.gold[4]));
  }),
  hen: sprite(14, 13, (s) => {
    s.part((p) =>
      p
        .ball(8, 8, 5, 4, R.bone)
        .ball(3.6, 4.6, 2.8, 2.8, R.bone)
        .poly(
          [
            [10, 6],
            [14, 2],
            [13, 9],
          ],
          R.bone,
        ),
    );
    s.rect(2, 1, 3, 2, R.red[2]).rect(0, 5, 1, 1, R.gold[3]).set(3, 4, INK).line(7, 12, 7, 13, R.gold[2]).line(9, 12, 9, 13, R.gold[2]);
  }),
  cloud: sprite(50, 28, (s) => {
    s.part((p) =>
      p
        .ball(14, 17, 13, 9, R.cream)
        .ball(35, 17, 14, 9.6, R.cream, -0.05)
        .ball(24, 11, 13, 10.5, R.cream)
        .ball(17, 21, 11, 5.5, R.cream, -0.1)
        .ball(32, 21.5, 12, 5.5, R.cream, -0.14),
    );
  }),
};
