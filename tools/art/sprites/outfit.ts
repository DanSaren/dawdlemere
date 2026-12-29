import { noise } from '../noise.ts';
import { INK, R, type Ramp, tones, WHITE } from '../palette.ts';
import { FINE, Surface, softly } from '../surface.ts';
import type { Texture } from '../texture.ts';
import { type Moment, type Side, type Spot, TALLER } from './poses.ts';

/**
 * The lamplighter, dressed. Every piece of gear is a layer of its own, painted
 * on the joints of each pose: a pauldron rides on the shoulder, a robe falls
 * around the feet. Whatever is violet here takes the colour of its tier in the
 * game, so gold, leather and linen stay what they are.
 */
const D = R.violet;
const PUPIL = 0x1d1828ff;
const legend = (hood: typeof R.red | typeof R.violet): Record<string, number> => ({
  K: INK,
  l: hood[3],
  H: hood[2],
  h: hood[1],
  d: hood[0],
  f: R.hair[2],
  g: R.hair[1],
  S: R.skin[3],
  s: R.skin[2],
  // Not quite ink, so that eyes stay when the ink line is softened.
  E: PUPIL,
});

const HEAD_DOWN = `
.....KKKKKK.....
...KKllHHHHKK...
..KllHHHHHHHHK..
..KlHHHHHHHHhK..
.KHHHHhhhhHHHhK.
.KHHhddddddhHhK.
.KHhdffffffdhhK.
.KHdffSffSfgdhK.
.KHdfSESSESgdhK.
.KhdSSESSESSdhK.
..KdsSSSSSSsdK..
...KKsSssSsKK...`;

const HEAD_UP = `
.....KKKKKK.....
...KKllHHHHKK...
..KllHHHHHHHHK..
..KlHHHHHHHHhK..
.KHHHHHHHHHHHhK.
.KHHHHHHHHHHHhK.
.KHHHHHHHHHHhhK.
.KHHHHHHHHHHhhK.
.KhHHHHHHHHhhhK.
.KhHHhHHHHhhhhK.
..KhhhhHHhhhhK..
...KKhhhhhhKK...`;

const HEAD_SIDE = `
....KKKKKK......
..KKllHHHHKK....
.KllHHHHHHHHK...
.KlHHHHHHHHHHK..
KHHHHHHHhhhhhK..
KHHHHHhhddddddK.
KHHHHHhdffffffK.
KHHHHhhdffSfSSK.
KhHHHhhdfSSESSK.
.KhHHhhdSSSESSK.
KhKhhhhdsSSSSK..
KK.KKKKKKsssK...`;

const BARE_DOWN = `
................
.....KKKKKK.....
...KKffffffKK...
..KffffffffffK..
..KffffffffffK..
.KfffffffffffgK.
.KgfffffffffggK.
.KgffSffSffffgK.
.KgffSESSESffgK.
.KgfSSESSESSfgK.
..KgsSSSSSSsgK..
...KKsSssSsKK...`;
const BARE_UP = `
................
.....KKKKKK.....
...KKffffffKK...
..KffffffffffK..
..KffffffffffK..
.KffffffffffggK.
.KffffffffffggK.
.KfffffffffgggK.
.KgffffffffgggK.
.KgfffffffggggK.
..KggfffffgggK..
...KKggggggKK...`;
const BARE_SIDE = `
................
.....KKKKKK.....
...KKffffffK....
..KffffffffffK..
.KfffffffffffK..
.KffffffffffffK.
.KffffffffffffK.
.KgfffffffSfSSK.
.KggffffgSSESSK.
..KggfffgSSESSK.
...KgggssSSSSK..
....KKKKKsssK...`;

const HOODED = { down: HEAD_DOWN, up: HEAD_UP, side: HEAD_SIDE } as const;
const BARE = { down: BARE_DOWN, up: BARE_UP, side: BARE_SIDE } as const;
const cloth: Texture = (x, y) => Math.sin(x * 0.9 + noise(x, y, 5, 3) * 3.4) * 0.5;
const strands: Texture = (x, y) => Math.sin(x * 2.1 + noise(x, y, 4, 7) * 4) * 0.6;

/** What only a fine picture has pixels for: a glint in the eye, a nose, a seam, hair that will not stay put. */
const face = (s: Surface, side: Side): void => {
  if (side === 'down') {
    s.rect(6, 8, 0.5, 0.5, WHITE).rect(9, 8, 0.5, 0.5, WHITE);
    s.rect(5.5, 10, 1, 0.5, R.pink[3]).rect(9.5, 10, 1, 0.5, R.pink[3]).rect(7.5, 10.5, 1, 0.5, R.skin[1]);
  } else if (side === 'side') s.rect(11.5, 10, 1, 0.5, R.pink[3]).rect(12, 8, 0.5, 0.5, WHITE);
};
const seams = (s: Surface, side: Side, ramp: typeof R.red | typeof R.violet): void => {
  if (side === 'down')
    s.line(4, 2, 6.5, 1, ramp[4], 0.5)
      .line(3, 4, 3, 6, ramp[3], 0.5)
      .line(4.5, 5, 10, 5, ramp[1], 0.5)
      .line(5, 7, 7, 6.5, R.hair[3], 0.5)
      .line(8.5, 6.5, 10, 7, R.hair[3], 0.5);
  else if (side === 'up') s.line(4, 2, 7, 1, ramp[4], 0.5).line(7.5, 6, 8, 10, ramp[1], 0.5).line(8, 6, 8.5, 9.5, ramp[3], 0.5);
  else
    s.line(3, 2, 6, 1, ramp[4], 0.5)
      .line(1.5, 5, 2.5, 9, ramp[1], 0.5)
      .line(4, 3, 4.5, 8, ramp[1], 0.5)
      .line(8, 6.5, 11, 6, R.hair[3], 0.5);
};

// ---- Heads. Painted once for each direction, with room around them for brims and feathers.

const [ROOM, ABOVE] = [6, 12];
const head = (look: string, side: Side, k: number): Surface => {
  const s = new Surface(16 + ROOM * 2, 14 + ABOVE, k);
  // Shapes that reach above or beside the head are given from its corner, so everything moves over first.
  const at = (points: readonly Spot[]): Spot[] => points.map(([x, y]) => [x + ROOM, y + ABOVE]);
  const part = (draw: (p: Surface) => void, strength = 0.8): void => void s.part(draw, true, strength);
  const base = (
    rows: string,
    ramp: typeof R.red | typeof R.violet,
    texture: Texture,
    of: typeof R.red | typeof R.violet | typeof R.hair,
  ): void => {
    const h = new Surface(16, 12, k);
    h.part((p) => p.grid(0, 0, rows, legend(ramp)).shade(of, texture), false, 0.9);
    face(h, side);
    if (rows === HOODED[side]) seams(h, side, ramp);
    h.soften();
    s.stamp(h, ROOM, ABOVE);
  };
  const [X, Y] = [ROOM, ABOVE];
  if (look === 'none') base(HOODED[side], R.red, cloth, R.red);
  if (look === 'hood') {
    // A ranger's hood: it runs to a point, and somebody has sewn a hem on it.
    if (side === 'side')
      part((p) =>
        p
          .poly(
            at([
              [5, 0.6],
              [0.6, 0.4],
              [-4.2, 4],
              [-3.4, 5],
              [0.4, 5.6],
              [2, 8],
            ]),
            D,
          )
          .shade(D, cloth),
      );
    if (side === 'up')
      part((p) =>
        p
          .poly(
            at([
              [4, 8],
              [12, 8],
              [9.6, 14],
              [8, 15.4],
              [6.6, 13.6],
            ]),
            D,
          )
          .shade(D, cloth),
      );
    base(HOODED[side], D, cloth, D);
    if (side === 'down') {
      part((p) =>
        p.poly(
          at([
            [4.6, 1.6],
            [8.6, -2.4],
            [11.4, 1.6],
          ]),
          D,
        ),
      );
      s.line(X + 3, Y + 6.5, X + 4.5, Y + 4.5, R.cream[3], 0.5).line(X + 4.5, Y + 4.5, X + 11, Y + 4.5, R.cream[3], 0.5);
      s.line(X + 11, Y + 4.5, X + 12.5, Y + 6.5, R.cream[2], 0.5).line(X + 3, Y + 6.5, X + 3, Y + 9.5, R.cream[3], 0.5);
      s.line(X + 12.5, Y + 6.5, X + 12.5, Y + 9.5, R.cream[2], 0.5);
    } else if (side === 'side') s.line(X + 7, Y + 5, X + 7, Y + 10, R.cream[3], 0.5).line(X + 7, Y + 5, X + 12.5, Y + 4.5, R.cream[3], 0.5);
    else s.line(X + 8, Y + 1, X + 8, Y + 12, D[1], 0.5);
  }
  if (look === 'helm') {
    const plume = (points: readonly Spot[]): void =>
      part((p) => p.poly(at(points), R.red).shade(R.red, (x, y) => Math.sin((x + y) * 2.4) * 0.9));
    if (side === 'side')
      plume([
        [10, 1],
        [8, -2.6],
        [3, -4.4],
        [-2, -2.6],
        [-4, 2],
        [-3.4, 6.6],
        [-1.6, 6],
        [-0.6, 2.4],
        [3, 0.4],
      ]);
    if (side === 'down')
      plume([
        [6.4, 1],
        [5.8, -2.4],
        [8, -4.8],
        [10.2, -2.4],
        [9.6, 1],
      ]);
    base(BARE[side], R.red, strands, R.hair);
    const dome = (cx: number, rx: number): void => part((p) => p.ball(X + cx, Y + 5.6, rx, 6.4, D).erase((_, y) => y > Y + 6), 1);
    if (side === 'down') {
      dome(8, 7.5);
      // Cheek guards and the bar over the nose leave the eyes free.
      part((p) =>
        p
          .poly(
            at([
              [0.6, 5.6],
              [3.4, 5.6],
              [3.8, 9],
              [4.8, 11.4],
              [2.4, 11],
            ]),
            D,
          )
          .poly(
            at([
              [12.6, 5.6],
              [15.4, 5.6],
              [13.6, 11],
              [11.2, 11.4],
              [12.2, 9],
            ]),
            D[1],
          ),
      );
      part((p) => p.rect(X + 0.6, Y + 5, 14.8, 1.5, D[3]).rect(X + 7.25, Y + 5, 1.5, 4, D[3]), 0.6);
      s.rect(X + 2, Y + 5.5, 0.5, 0.5, D[1])
        .rect(X + 5, Y + 5.5, 0.5, 0.5, D[1])
        .rect(X + 10.5, Y + 5.5, 0.5, 0.5, D[1])
        .rect(X + 13.5, Y + 5.5, 0.5, 0.5, D[1]);
      s.line(X + 4, Y + 2.5, X + 6, Y + 1, D[4], 1)
        .rect(X + 7.75, Y + 0, 0.5, 5, D[4])
        .rect(X + 8.25, Y + 0, 0.5, 5, D[1]);
    } else if (side === 'side') {
      dome(7.2, 7.2);
      part((p) =>
        p
          .poly(
            at([
              [0.2, 5.6],
              [7, 5.6],
              [7.2, 10],
              [2.6, 10.8],
              [-0.4, 9.8],
            ]),
            D[1],
          )
          .poly(
            at([
              [6.4, 5.6],
              [9.4, 5.6],
              [9.2, 9],
              [10.2, 11.6],
              [7.4, 11],
            ]),
            D,
          ),
      );
      part((p) => p.rect(X + 0.2, Y + 5, 14, 1.5, D[3]).rect(X + 13, Y + 5, 1.2, 3.4, D[3]), 0.6);
      s.rect(X + 2, Y + 5.5, 0.5, 0.5, D[1])
        .rect(X + 6, Y + 5.5, 0.5, 0.5, D[1])
        .rect(X + 10, Y + 5.5, 0.5, 0.5, D[1]);
      s.line(X + 4, Y + 2.5, X + 6.5, Y + 1, D[4], 1);
    } else {
      part(
        (p) =>
          p.poly(
            at([
              [1, 5.6],
              [15, 5.6],
              [13.8, 10.8],
              [2.2, 10.8],
            ]),
            D,
          ),
        0.9,
      );
      dome(8, 7.5);
      part((p) => p.rect(X + 0.6, Y + 5, 14.8, 1.5, D[2]), 0.6);
      s.line(X + 2.5, Y + 9, X + 13, Y + 9, D[1], 0.5).line(X + 4, Y + 2.5, X + 6, Y + 1, D[4], 1);
      plume([
        [6.4, 2],
        [5.8, -2.4],
        [8, -4.8],
        [10.2, -2.4],
        [9.8, 5],
        [8, 9],
        [6.6, 5],
      ]);
    }
  }
  if (look === 'hat') {
    base(BARE[side], R.red, strands, R.hair);
    // The brim keeps the brow in the shade.
    if (side !== 'up') s.fill((x, y) => (y >= Y + 5 && y < Y + 7.5 && s.get(x, y) === R.skin[3] ? R.skin[2] : undefined));
    const bend: readonly Spot[] =
      side === 'side'
        ? [
            [2.4, 4],
            [12.4, 4],
            [10, -1.6],
            [7, -6.4],
            [2, -9],
            [-3, -7.6],
            [-3.6, -5.6],
            [0.8, -6],
            [3, -3],
          ]
        : [
            [3, 4],
            [13, 4],
            [11, -1.6],
            [11, -5.6],
            [13.6, -8.6],
            [12.4, -10],
            [8, -9],
            [5.4, -4.4],
          ];
    const flip = side === 'up' ? bend.map(([x, y]): Spot => [16 - x, y]) : bend;
    part((p) => p.ball(X + 8 - (side === 'side' ? 0.6 : 0), Y + 4.2, side === 'side' ? 10 : 10.6, 2.6, D).shade(D, cloth), 0.9);
    part((p) => p.poly(at(flip), D).shade(D, (x, y) => cloth(x, y) + Math.sin(y * 1.8 + x * 0.6) * 0.5), 1);
    part(
      (p) =>
        p.poly(
          at([
            [3, 4.4],
            [13, 4.4],
            [12.4, 2.2],
            [3.6, 2.2],
          ]),
          R.gold,
        ),
      0.6,
    );
    if (side !== 'up') {
      const x = X + (side === 'side' ? 9.4 : 7.5);
      s.rect(x, Y + 2, 1.5, 2.5, R.cream[4]).rect(x - 0.5, Y + 2.5, 2.5, 1, R.cream[4]);
    }
    // A patch, and a star or two nobody can wash out.
    s.rect(X + (side === 'up' ? 9 : 6.5), Y - 2.5, 0.5, 0.5, D[4])
      .rect(X + 8.5, Y - 4.5, 0.5, 0.5, D[4])
      .rect(X + 9, Y - 0.5, 1, 0.5, D[4]);
  }
  return s;
};

// ---- The body

export const [WIDE, HIGH] = [40, 40];
const [FOOT_X, FOOT_Y] = [20, 39];
interface Joints {
  readonly side: Side;
  readonly shield: 'arm' | 'back';
  readonly hip: Spot;
  readonly chest: Spot;
  readonly feet: readonly [near: Spot, far: Spot];
  readonly near: Spot | undefined;
  readonly far: Spot | undefined;
  readonly shoulders: readonly [near: Spot, far: Spot];
  readonly head: Spot;
  readonly flow: number;
  readonly half: number;
}
const joints = (side: Side, m: Moment, shield: 'arm' | 'back'): Joints => {
  const { lean = 0, sink = 0, nod = 0, feet, near, far, flow = 0 } = m;
  const at = ([x, y]: Spot): Spot => [FOOT_X + x, FOOT_Y + y];
  const chest: Spot = [FOOT_X + lean * 0.6, FOOT_Y - 8 - TALLER + sink];
  const profile = side === 'side';
  return {
    side,
    shield,
    flow,
    chest,
    hip: [FOOT_X, FOOT_Y - 5 + sink],
    feet: [at(feet[0]), at(feet[1])],
    near: near && at(near),
    far: far && at(far),
    shoulders: [
      [chest[0] + (profile ? -0.5 : 4.2), chest[1] + 0.5],
      [chest[0] - (profile ? -1.5 : 4.2), chest[1] + 0.5],
    ],
    head: [FOOT_X - 8 + lean, FOOT_Y - 20.5 - TALLER + sink + nod],
    half: profile ? 3 : 4,
  };
};
const elbowOf = (from: Spot, to: Spot): Spot => {
  const reach = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const bend = Math.max(0, 7.4 - reach) * 0.42;
  const [nx, ny] = reach ? [-(to[1] - from[1]) / reach, (to[0] - from[0]) / reach] : [0, 1];
  return [(from[0] + to[0]) / 2 + nx * bend * -0.4, (from[1] + to[1]) / 2 + Math.abs(ny) * bend];
};
type Ink = (draw: (p: Surface) => void, strength?: number) => void;
const limb = (p: Surface, a: Spot, b: Spot, colour: number, width: number): Surface =>
  p.line(a[0] - width / 2, a[1] - width / 2, b[0] - width / 2, b[1] - width / 2, colour, width);
const along = (a: Spot, b: Spot, t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const sleeve = (ink: Ink, look: string, from: Spot, to: Spot, back: boolean, j: Joints): void => {
  const elbow = elbowOf(from, to);
  const [mid, light] = back ? [1, 2] : [2, 3];
  if (look === 'shirt')
    ink((p) => {
      limb(p, from, elbow, R.cream[mid as 2], 2);
      limb(p, elbow, to, R.cream[mid as 2], 1.5);
    });
  if (look === 'tunic') {
    ink((p) => {
      limb(p, elbow, to, R.cream[mid as 2], 1.5);
      limb(p, along(elbow, to, 0.35), to, R.wood[mid as 2], 2);
    });
    ink((p) => {
      limb(p, from, elbow, D[mid as 2], 2.5);
      p.line(from[0] - 1.25, from[1] - 1.25, elbow[0] - 1.25, elbow[1] - 1.25, D[light as 3], 0.5);
    });
  }
  if (look === 'plate') {
    // Mail above, a vambrace below, and on the shoulder a pauldron that goes wherever the arm goes.
    ink((p) =>
      limb(p, from, elbow, R.slate[mid as 2], 2).shade(R.slate, (x, y) => ((Math.floor(x * 2) + Math.floor(y * 2)) % 2 ? 0.8 : -0.6)),
    );
    ink((p) => {
      limb(p, elbow, along(elbow, to, 0.9), D[mid as 2], 2.5);
      p.line(elbow[0] - 1, elbow[1] - 1.25, to[0] - 1, to[1] - 1.25, D[back ? 2 : 4], 0.5);
    });
    ink((p) => p.ball(elbow[0], elbow[1], 1.3, 1.3, D, back ? -0.3 : 0));
    const [sx, y] = along(from, elbow, 0.12);
    const x = sx + (j.side === 'side' ? 0 : Math.sign(sx - j.chest[0]) * 0.8);
    const wide = j.side === 'side' ? 2.7 : 2.4;
    ink((p) => p.ball(x, y - 0.4, wide, 2.3, D, back ? -0.35 : 0.1).line(x - wide + 0.6, y + 1.2, x + wide - 1, y + 1.2, D[1], 0.5), 1);
  }
  if (look === 'robe') {
    // Wide at the wrist, and it hangs.
    const reach = Math.max(0.1, Math.hypot(to[0] - elbow[0], to[1] - elbow[1]));
    const [ux, uy] = [(to[0] - elbow[0]) / reach, (to[1] - elbow[1]) / reach];
    const [px, py] = [-uy, ux];
    const down = py < 0 ? -1 : 1;
    const end: Spot = [to[0] - ux * 0.6, to[1] - uy * 0.6];
    ink((p) => {
      limb(p, from, elbow, D[mid as 2], 2.5);
      p.ball(elbow[0], elbow[1], 1.4, 1.4, D, back ? -0.35 : 0);
      p.poly(
        [
          [elbow[0] - px * down * 1.1, elbow[1] - py * down * 1.1],
          [end[0] - px * down * 1.2, end[1] - py * down * 1.2],
          [end[0] + px * down * 2.6, end[1] + py * down * 2.6 + 0.6],
          [elbow[0] + px * down * 1.3, elbow[1] + py * down * 1.3],
        ],
        back ? D[1] : D,
      );
    });
    ink(
      (p) =>
        p.line(
          end[0] - px * down * 1.2,
          end[1] - py * down * 1.2,
          end[0] + px * down * 2.2,
          end[1] + py * down * 2.2 + 0.4,
          R.gold[back ? 1 : 3],
          0.5,
        ),
      0.3,
    );
  }
};
const hand = (ink: Ink, look: string, from: Spot, to: Spot, back: boolean): void => {
  if (look === 'bare') return ink((p) => p.ball(to[0], to[1], 1.4, 1.4, R.skin, back ? -0.35 : 0));
  // Leather fingers, and a cuff in the colour of the tier.
  const elbow = elbowOf(from, to);
  ink((p) => p.ball(to[0], to[1], 1.5, 1.5, R.wood, back ? -0.3 : 0.15));
  ink((p) => limb(p, along(to, elbow, 0.5), along(to, elbow, 0.36), D[back ? 1 : 3], 2.75));
};

const legs = (ink: Ink, look: string, j: Joints): void => {
  for (const i of [1, 0] as const) {
    const [x, y] = j.feet[i];
    const toe = j.side === 'side' ? 1 : 0;
    const far = i === 1 && j.side === 'side';
    ink((p) => {
      p.line(j.hip[0] + (x - FOOT_X) * 0.45 - 1, j.hip[1] - 0.5, x - 1, y - 3, far ? R.wood[0] : R.wood[1], 2);
      if (look === 'bare') {
        p.rect(x - 1.5, y - 3, 3, 2, R.wood[2])
          .rect(x - 1.5, y - 1.5, 3 + toe, 1.5, R.wood[2])
          .rect(x - 1.5, y - 0.5, 3 + toe, 0.5, R.wood[0]);
        p.rect(x - 1.5, y - 3, 1, 2, R.wood[3]).rect(x - 1.5, y - 2, 3, 0.5, R.wood[1]);
      }
    });
    if (look === 'boots')
      ink((p) => {
        // Leather up to the knee, a guard on the shin, and folded over at the top.
        p.rect(x - 1.5, y - 4, 3, 3.5, R.wood[far ? 1 : 2]).rect(x - 1.5, y - 1.75, 3.25 + toe, 1.75, R.wood[far ? 1 : 2]);
        p.rect(x - 0.5 + toe * 0.5, y - 3.5, 1.5, 2, D[far ? 1 : 3]).rect(x + toe * 0.75, y - 1.5, 1.25 + toe * 0.5, 0.75, D[far ? 1 : 3]);
        p.rect(x - 2, y - 5, 4, 1.25, D[far ? 1 : 3]).rect(x - 2, y - 4, 4, 0.5, D[1]);
        p.rect(x - 1.5, y - 0.5, 3.25 + toe, 0.5, R.wood[0]);
      });
  }
};

const trunk = (j: Joints, grow = 0): Spot[] => [
  [j.chest[0] - j.half + 0.5, j.chest[1] - 1.5],
  [j.chest[0] + j.half - 0.5, j.chest[1] - 1.5],
  [j.hip[0] + j.half + 0.3 + grow, j.hip[1] + 1],
  [j.hip[0] - j.half - 0.3 - grow, j.hip[1] + 1],
];
const belt = (p: Surface, j: Joints): void => {
  const { hip, half, side } = j;
  p.rect(hip[0] - half - 0.25, hip[1] - 1.5, half * 2 + 0.5, 1.5, R.wood[2]).rect(
    hip[0] - half - 0.25,
    hip[1] - 0.5,
    half * 2 + 0.5,
    0.5,
    R.wood[1],
  );
  if (side === 'up') return;
  const x = hip[0] + (side === 'side' ? 1 : -1);
  p.rect(x, hip[1] - 1.5, 2, 1.5, R.gold[3]).rect(x + 0.5, hip[1] - 1, 1, 0.5, R.wood[1]);
};
const scarf = (ink: Ink, { side, chest }: Joints, slim = 0): void =>
  ink(
    (p) =>
      p
        .ball(chest[0] + (side === 'side' ? 0.6 : 0), chest[1] - 0.4 - slim, side === 'side' ? 3.8 : 4.8, 2.1, R.cream)
        .rect(chest[0] - 3, chest[1] + 0.6 - slim, 6, 0.5, R.cream[1]),
    0.5,
  );
const torso = (ink: Ink, look: string, j: Joints): void => {
  const { chest, hip, half, side, feet, flow } = j;
  const front = side === 'side' ? 1.4 : 0;
  if (look === 'shirt') {
    ink((p) => {
      p.poly(trunk(j), R.cream[2])
        .rect(chest[0] - half + 0.5, chest[1] - 1, 1.5, 5, R.cream[3])
        .rect(chest[0] + half - 1.5, chest[1], 1.5, 5, R.cream[1]);
      belt(p, j);
    });
    scarf(ink, j);
  }
  if (look === 'tunic') {
    // A skirt with a slit, laces at the chest, and a strap for everything that has no pocket.
    ink((p) =>
      p
        .poly(
          [
            [hip[0] - half, hip[1] - 1],
            [hip[0] + half, hip[1] - 1],
            [hip[0] + half + 1.4, hip[1] + 2.4],
            [hip[0] - half - 1.4 - Math.max(0, flow) * 0.25, hip[1] + 2.4],
          ],
          D,
        )
        .shade(D, cloth)
        .rect(hip[0] - half - 2, hip[1] + 1.9, half * 2 + 4, 0.5, 0),
    );
    ink((p) => {
      p.poly(trunk(j), D[2])
        .rect(chest[0] - half + 0.5, chest[1] - 1, 1.5, 5, D[3])
        .rect(chest[0] + half - 1.5, chest[1], 1.5, 5, D[1]);
      belt(p, j);
    });
    ink((p) => p.line(chest[0] - half + 0.5, chest[1] + 0.5, hip[0] + half - 1.5, hip[1] - 2, R.wood[3], 1), 0.3);
    if (side !== 'up')
      ink(
        (p) =>
          p.rect(chest[0] + front - 0.5, chest[1] + 1, 1, 0.5, R.cream[4]).rect(chest[0] + front - 0.5, chest[1] + 2, 1, 0.5, R.cream[4]),
        0,
      );
    scarf(ink, j);
  }
  if (look === 'plate') {
    // Tassets first, then the breastplate over them: round, with a ridge down the middle that catches the light.
    ink((p) => {
      p.poly(
        [
          [hip[0] - half + 0.4, hip[1] - 1.5],
          [hip[0] + half - 0.4, hip[1] - 1.5],
          [hip[0] + half + 1.2, hip[1] + 1.8],
          [hip[0] - half - 1.2, hip[1] + 1.8],
        ],
        D,
      );
      p.rect(hip[0] - half - 1, hip[1], half * 2 + 2, 0.5, D[1]);
      if (side !== 'side') p.rect(hip[0] - 0.25, hip[1] - 1, 0.5, 3, D[0]);
    }, 0.8);
    ink(
      (p) =>
        p
          .rect(hip[0] - half + 0.25, hip[1] - 2, half * 2 - 0.5, 1, R.wood[1])
          .rect(hip[0] + front - 0.75, hip[1] - 2, 1.5, 1, side === 'up' ? R.wood[1] : R.gold[3]),
      0.4,
    );
    const [cx, cy] = [chest[0] + (side === 'side' ? 0.6 : 0), chest[1] + 1.4];
    ink((p) => p.ball(cx, cy + 0.6, half + (side === 'side' ? 1.3 : 0.9), 5, D, 0.34).erase((_, y) => y > hip[1] - 1.5), 1);
    ink((p) => {
      if (side === 'up') p.rect(cx - 0.25, cy - 2, 0.5, 4, D[1]);
      else p.rect(cx + front - 0.5, cy - 1, 0.5, 3, D[4]).rect(cx + front, cy - 1, 0.5, 3, D[1]);
    }, 0);
    scarf(ink, j, 0.9);
  }
  if (look === 'robe') {
    // To the ankles, and always a moment behind the feet.
    const xs = feet.map((f) => f[0]);
    const lag = Math.max(-1, Math.min(2.4, flow)) * 0.5;
    const [left, right] = [Math.min(...xs) - 2.8 - (side === 'side' ? lag : 0), Math.max(...xs) + 2.8 + (side === 'side' ? 0.4 : 0)];
    const hem = FOOT_Y - 1.2;
    // A high waist, so that the skirt has room to fall.
    const waist = hip[1] - 2.4;
    const swish = side === 'side' ? 0 : flow * 0.7;
    const [l, r] = [Math.min(left, hip[0] - half - 1.8) + swish, Math.max(right, hip[0] + half + 1.8) + swish];
    const skirt: Spot[] = [
      [hip[0] - half, waist],
      [hip[0] + half, waist],
      [hip[0] + half + 1.1, waist + 3],
      [r, hem - 0.4],
      [(l + r) / 2, hem + 0.6],
      [l, hem - 0.4],
      [hip[0] - half - 1.1, waist + 3],
    ];
    ink((p) => p.poly(skirt, D).shade(D, (x, y) => Math.sin(((x - hip[0]) / Math.max(1, y - hip[1] + 5)) * 13) * 0.9), 0.9);
    ink((p) => p.poly(skirt, R.gold[3]).erase((x, y) => y < hem - 0.35 - Math.abs((x - (l + r) / 2) / (r - l)) * 1.6), 0.2);
    ink((p) => p.poly(trunk(j), D).shade(D, cloth));
    // Open down the front, with a woven edge.
    if (side !== 'up')
      ink(
        (p) =>
          p
            .line(chest[0] + front, chest[1] + 1, hip[0] + front, waist - 1, R.gold[3], 0.5)
            .line(hip[0] + front, waist + 1, hip[0] + front + (r + l - hip[0] * 2) * 0.25, hem - 0.5, R.gold[2], 0.5),
        0,
      );
    ink(
      (p) =>
        p
          .rect(hip[0] - half - 0.25, waist - 0.75, half * 2 + 0.5, 1.5, R.cream[3])
          .rect(hip[0] - half - 0.25, waist + 0.25, half * 2 + 0.5, 0.5, R.cream[1]),
      0.4,
    );
    // A wide collar in place of the scarf.
    ink((p) => p.ball(chest[0] + front * 0.4, chest[1] - 0.8, half + 1.2, 2.3, D, 0.2), 0.8);
    ink((p) => p.line(chest[0] - half + 0.5, chest[1] + 0.75, chest[0] + half - 1 + front * 0.4, chest[1] + 0.75, R.gold[3], 0.5), 0);
  }
};

/** From the front the cloak is only seen left and right of the body; from the side and behind it covers the back. */
const cape = (ink: Ink, j: Joints): void => {
  const { chest, flow } = j;
  const hem = FOOT_Y - 2.4;
  ink(
    (p) =>
      p
        .poly(
          [
            [chest[0] - 5.6, chest[1] - 1],
            [chest[0] + 5.6, chest[1] - 1],
            [FOOT_X + 9.6 + flow, hem - 0.6],
            [FOOT_X + flow * 0.6, hem],
            [FOOT_X - 9.6 + flow, hem - 0.6],
          ],
          D[1],
        )
        .shade(D, (x) => Math.sin((x - FOOT_X) * 1.7) * 0.7),
    0.6,
  );
};
const mantle = (ink: Ink, j: Joints): void => {
  const { chest, side, flow } = j;
  const hem = FOOT_Y - 2.4;
  const folds = (x: number, y: number): number =>
    Math.sin(((x - chest[0] + flow * ((y - chest[1]) / 10)) / Math.max(4, y - chest[1] + 6)) * 17) * 1.1;
  if (side === 'side') {
    const back = chest[0] - 6.6 - Math.max(-1.4, flow) * 1.3;
    ink(
      (p) =>
        p
          .poly(
            [
              [chest[0] + 1.6, chest[1] - 1.8],
              [chest[0] - 2.6, chest[1] - 2],
              [chest[0] - 5 - flow * 0.4, chest[1] + 3],
              [back, hem - Math.max(0, flow) * 0.55],
              [back + 3.2, hem + 0.2 - Math.max(0, flow) * 0.2],
              [FOOT_X - 1.2 - flow * 0.4, hem - 0.4],
              [chest[0] - 0.2, chest[1] + 3],
            ],
            D,
          )
          .shade(D, folds),
      0.9,
    );
  }
  if (side === 'up')
    ink(
      (p) =>
        p
          .poly(
            [
              [chest[0] - 4.4, chest[1] - 1.6],
              [chest[0] + 4.4, chest[1] - 1.6],
              [chest[0] + 5.4, chest[1] + 3],
              [FOOT_X + 6.4 + flow, hem - 0.4],
              [FOOT_X + flow * 0.8, hem + 0.6],
              [FOOT_X - 6.4 + flow, hem - 0.4],
              [chest[0] - 5.4, chest[1] + 3],
            ],
            D,
          )
          .shade(D, folds),
      0.9,
    );
  // The collar, and the clasp that holds it all.
  const x = chest[0] + (side === 'side' ? 0.4 : 0);
  ink((p) => p.ball(x, chest[1] - 0.5, side === 'side' ? 4.2 : 5.6, 2, D, 0.1), 0.9);
  if (side !== 'up') ink((p) => p.ball(x + (side === 'side' ? 2.6 : 0), chest[1] + 0.9, 1.1, 1.1, R.gold));
};
const guard = (ink: Ink, j: Joints, where: 'arm' | 'back'): void => {
  if (j.shield !== where) return;
  const { side, chest, hip, far } = j;
  const face = (x: number, y: number, rx: number, ry: number): void => {
    ink((p) => p.ball(x, y, rx, ry, R.wood, 0.1), 1);
    ink((p) => p.ball(x, y, rx - 0.75, ry - 0.75, D, 0.1), 1);
    if (rx > 2) ink((p) => p.ball(x, y, 1.1, 1.2, R.gold), 0.8);
  };
  if (where === 'arm' && far)
    face(far[0] + (side === 'side' ? 0.8 : -1.8), far[1] + (side === 'side' ? -0.4 : 0.4), side === 'side' ? 3.4 : 3.7, 4.5);
  if (where === 'back') {
    if (side === 'up') face(chest[0], hip[1] - 1.6, 4.9, 5.1);
    else if (side === 'side') face(chest[0] - 4.6 - Math.max(0, j.flow) * 0.3, hip[1] - 1.8, 1.9, 4.9);
  }
};

// ---- Layers, from back to front

export interface Layer {
  /** Whose colour and whose kind it takes. */
  readonly slot: 'head' | 'body' | 'hands' | 'feet' | 'cloak' | 'shield' | 'amulet';
  readonly looks: readonly string[];
  readonly paint: (ink: Ink, look: string, j: Joints, s: Surface) => void;
}
const BODY = ['shirt', 'tunic', 'plate', 'robe'] as const;
export const LAYERS: readonly Layer[] = [
  { slot: 'cloak', looks: ['cloak'], paint: (ink, _, j) => j.side === 'down' && cape(ink, j) },
  { slot: 'body', looks: BODY, paint: (ink, look, j) => j.side === 'side' && j.far && sleeve(ink, look, j.shoulders[1], j.far, true, j) },
  {
    slot: 'hands',
    looks: ['bare', 'gloves'],
    paint: (ink, look, j) => j.side === 'side' && j.far && hand(ink, look, j.shoulders[1], j.far, true),
  },
  { slot: 'shield', looks: ['shield'], paint: (ink, _, j) => j.side === 'side' && guard(ink, j, 'arm') },
  { slot: 'feet', looks: ['bare', 'boots'], paint: legs },
  { slot: 'body', looks: BODY, paint: torso },
  {
    slot: 'amulet',
    looks: ['amulet'],
    paint: (ink, _, { side, chest }) =>
      side !== 'up' &&
      ink((p) =>
        p
          .ball(chest[0] + (side === 'side' ? 2 : 0), chest[1] + 2.4, 1.1, 1.1, D, 0.2)
          .rect(chest[0] + (side === 'side' ? 1.5 : -0.5), chest[1] + 1, 1, 0.5, R.gold[3]),
      ),
  },
  { slot: 'cloak', looks: ['cloak'], paint: (ink, _, j) => mantle(ink, j) },
  { slot: 'shield', looks: ['shield'], paint: (ink, _, j) => j.side === 'side' && guard(ink, j, 'back') },
  {
    slot: 'head',
    looks: ['none', 'helm', 'hood', 'hat'],
    paint: (_, look, j, s) => void s.stamp(headOf(look, j.side, s.k), j.head[0] - ROOM, j.head[1] - ABOVE),
  },
  {
    slot: 'body',
    looks: BODY,
    paint: (ink, look, j) => {
      if (j.side !== 'side' && j.far) sleeve(ink, look, j.shoulders[1], j.far, false, j);
      if (j.near) sleeve(ink, look, j.shoulders[0], j.near, false, j);
    },
  },
  {
    slot: 'hands',
    looks: ['bare', 'gloves'],
    paint: (ink, look, j) => {
      if (j.side !== 'side' && j.far) hand(ink, look, j.shoulders[1], j.far, false);
      if (j.near) hand(ink, look, j.shoulders[0], j.near, false);
    },
  },
  { slot: 'shield', looks: ['shield'], paint: (ink, _, j) => j.side !== 'side' && guard(ink, j, j.side === 'down' ? 'arm' : 'back') },
];
const heads = new Map<string, Surface>();
const headOf = (look: string, side: Side, k: number): Surface => {
  const key = `${look}/${side}/${k}`;
  const known = heads.get(key) ?? head(look, side, k);
  heads.set(key, known);
  return known;
};

export function paintLayer(layer: Layer, look: string, side: Side, m: Moment, shield: 'arm' | 'back', k = FINE): Surface {
  return softly(() => {
    const s = new Surface(WIDE, HIGH, k);
    layer.paint((draw, strength = 0.8) => void s.part(draw, strength > 0, strength), look, joints(side, m, shield), s);
    return s;
  });
}
export type Wear = Partial<Record<Layer['slot'], string>>;
type Dyes = Partial<Record<string, Ramp | undefined>>;
/** Everything at once, for pictures that are not part of the game. */
export function dressed(side: Side, m: Moment, wear: Wear = {}, shield: 'arm' | 'back' = 'back', k = FINE, dyes: Dyes = {}): Surface {
  const s = new Surface(WIDE, HIGH, k);
  const worn: Wear = { body: 'tunic', head: 'none', hands: 'bare', feet: 'bare', ...wear };
  for (const layer of LAYERS) {
    const look = worn[layer.slot];
    if (!look) continue;
    const painted = paintLayer(layer, look, side, m, shield, k);
    const dye = dyes[layer.slot];
    const to = dye && tones(dye);
    const swap = new Map(tones(D).map((c, i) => [c, to?.[i] ?? c]));
    s.stamp(to ? painted.map((c) => swap.get(c) ?? c) : painted, 0, 0);
  }
  return s;
}
