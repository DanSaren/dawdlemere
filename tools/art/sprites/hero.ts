import { INK, R } from '../palette.ts';
import { Surface } from '../surface.ts';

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

function pose(head: string, body: string, legs: string, bob: number): Surface {
  return new Surface(16, HEIGHT)
    .grid(0, 17, legs, LEGEND)
    .grid(0, 12 + bob, body, LEGEND)
    .grid(0, bob, head, LEGEND);
}

const walk = (head: string, body: string, legs: string[]): Surface[] => [
  pose(head, body, legs[0] as string, 0),
  pose(head, body, legs[1] as string, 1),
  pose(head, body, legs[0] as string, 0),
  pose(head, body, legs[2] as string, 1),
];

export const hero: Record<string, Surface | Surface[]> = {
  'hero-down': walk(HEAD_DOWN, BODY_DOWN, LEGS_FRONT),
  'hero-up': walk(HEAD_UP, BODY_UP, LEGS_FRONT),
  'hero-side': walk(HEAD_SIDE, BODY_SIDE, LEGS_SIDE),
};
