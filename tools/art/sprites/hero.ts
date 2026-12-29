import { noise } from '../noise.ts';
import { INK, R, WHITE } from '../palette.ts';
import { FINE, Surface } from '../surface.ts';
import type { Texture } from '../texture.ts';

/**
 * The lamplighter: a small figure in a big hood. Hood and tunic use the red
 * and violet ramps, which the game swaps for the colours of the armour worn.
 */
const LEGEND = {
  K: INK,
  l: R.red[3],
  H: R.red[2],
  h: R.red[1],
  d: R.red[0],
  f: R.hair[2],
  g: R.hair[1],
  S: R.skin[3],
  s: R.skin[2],
  E: INK,
  p: R.pink[2],
  W: R.cream[3],
  w: R.cream[2],
  C: R.violet[2],
  c: R.violet[1],
  L: R.violet[3],
  b: R.wood[2],
  y: R.gold[3],
  B: R.wood[2],
  n: R.wood[1],
};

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

const BODY_DOWN = `
...KWWWWWWWWK...
..KCKwWWWWwKcK..
.KSCKLCCCCCKcSK.
.KsKKbbyybbKKsK.
..K.KLCCCCcK.K..`;
const BODY_UP = `
...KWWWWWWWWK...
..KCKwWWWWwKcK..
.KSCKLCCCCCKcSK.
.KsKKbbbbbbKKsK.
..K.KLCCCCcK.K..`;
const BODY_SIDE = `
....KWWWWWWK....
....KwWWWCCK....
....KLCSSCcK....
....KbbssbbK....
....KLCCCCcK....`;

const LEGS_FRONT = [
  `
....KBBKKBBK....
....KnnKKnnK....
.....KK..KK.....`,
  `
....KBBKKBBK....
....KnnK.KK.....
.....KK.........`,
  `
....KBBKKBBK....
.....KK.KnnK....
.........KK.....`,
];
const LEGS_SIDE = [
  `
....KBBKKBBK....
....KnnKKnnK....
.....KK..KK.....`,
  `
...KBBKKKBBK....
...KnnK..KnnK...
....KK....KK....`,
  `
.....KBBBBK.....
.....KnnnnK.....
......KKKK......`,
];

const HEIGHT = 20;

/** What only a fine picture has pixels for: folds in the hood, strands of hair, a buckle, a nose. */
type Touch = (s: Surface, bob: number) => void;
const cloth: Texture = (x, y) => Math.sin(x * 0.9 + noise(x, y, 5, 3) * 3.4) * 0.5;

const DOWN: Touch = (s, bob) => {
  s.line(4, 2 + bob, 6.5, 1 + bob, R.red[4], 0.5).line(3, 4 + bob, 3, 6 + bob, R.red[3], 0.5);
  // The seam of the hood, and hair that will not stay under it.
  s.line(4.5, 5 + bob, 10, 5 + bob, R.red[1], 0.5)
    .line(5, 7 + bob, 7, 6.5 + bob, R.hair[3], 0.5)
    .line(8.5, 6.5 + bob, 10, 7 + bob, R.hair[3], 0.5);
  s.rect(6, 8, 0.5, 0.5, WHITE).rect(9, 8, 0.5, 0.5, WHITE);
  s.rect(5.5, 10 + bob, 1, 0.5, R.pink[3])
    .rect(9.5, 10 + bob, 1, 0.5, R.pink[3])
    .rect(7.5, 10.5 + bob, 1, 0.5, R.skin[1]);
  s.rect(7, 15 + bob, 2, 1, R.gold[3])
    .rect(7.5, 15.5 + bob, 1, 0.5, R.wood[1])
    .line(8, 14 + bob, 8, 14.5 + bob, R.violet[1], 0.5);
};
const UP: Touch = (s, bob) => {
  s.line(4, 2 + bob, 7, 1 + bob, R.red[4], 0.5)
    .line(7.5, 3 + bob, 8, 10 + bob, R.red[1], 0.5)
    .line(8, 3 + bob, 8.5, 9 + bob, R.red[3], 0.5);
};
const SIDE: Touch = (s, bob) => {
  s.line(3, 2 + bob, 6, 1 + bob, R.red[4], 0.5)
    .line(1.5, 5 + bob, 2.5, 9 + bob, R.red[1], 0.5)
    .line(4, 3 + bob, 4.5, 8 + bob, R.red[1], 0.5);
  s.line(8, 6.5 + bob, 11, 6 + bob, R.hair[3], 0.5)
    .rect(11.5, 10 + bob, 1, 0.5, R.pink[3])
    .rect(12, 8 + bob, 0.5, 0.5, WHITE);
  s.rect(7, 15 + bob, 1.5, 0.5, R.skin[1]);
};

function pose(head: string, body: string, legs: string, bob: number, touch: Touch): Surface {
  const make = (k: number): Surface =>
    new Surface(16, HEIGHT, k)
      .part((p) => p.grid(0, 17, legs, LEGEND), false, 0.7)
      .part((p) => p.grid(0, 12 + bob, body, LEGEND), false, 0.7)
      .part((p) => p.grid(0, bob, head, LEGEND).shade(R.red, cloth), false, 0.9)
      .detail((s) => touch(s, bob));
  const s = make(FINE);
  s.again = make;
  return s;
}

const walk = (head: string, body: string, legs: string[], touch: Touch): Surface[] => [
  pose(head, body, legs[0] as string, 0, touch),
  pose(head, body, legs[1] as string, 1, touch),
  pose(head, body, legs[0] as string, 0, touch),
  pose(head, body, legs[2] as string, 1, touch),
];

export const hero: Record<string, Surface | Surface[]> = {
  'hero-down': walk(HEAD_DOWN, BODY_DOWN, LEGS_FRONT, DOWN),
  'hero-up': walk(HEAD_UP, BODY_UP, LEGS_FRONT, UP),
  'hero-side': walk(HEAD_SIDE, BODY_SIDE, LEGS_SIDE, SIDE),
};
