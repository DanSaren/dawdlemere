import { hash, smooth } from '../noise.ts';
import { blend, CLEAR, type Colour, INK, mix, R, type Ramp, toneAt, WHITE } from '../palette.ts';
import { Surface } from '../surface.ts';

/** Digits for the numbers that fly off a hit, three by five pixels with an outline. */
const SHAPES: Record<string, string> = {
  '0': '###|#.#|#.#|#.#|###',
  '1': '.#.|##.|.#.|.#.|###',
  '2': '###|..#|###|#..|###',
  '3': '###|..#|.##|..#|###',
  '4': '#.#|#.#|###|..#|..#',
  '5': '###|#..|###|..#|###',
  '6': '###|#..|###|#.#|###',
  '7': '###|..#|..#|.#.|.#.',
  '8': '###|#.#|###|#.#|###',
  '9': '###|#.#|###|..#|###',
  '.': '...|...|...|...|.#.',
  '+': '...|.#.|###|.#.|...',
  K: '#.#|#.#|##.|#.#|#.#',
  M: '#.#|###|###|#.#|#.#',
  B: '##.|#.#|##.|#.#|##.',
  T: '###|.#.|.#.|.#.|.#.',
};
export const GLYPHS = Object.keys(SHAPES).join('');

const digits = (top: number, bottom: number): Surface[] =>
  Object.values(SHAPES).map((rows) => {
    const s = new Surface(5, 7);
    rows.split('|').forEach((row, y) => [...row].forEach((c, x) => c === '#' && s.set(x + 1, y + 1, y < 2 ? top : bottom)));
    s.detail(() =>
      rows
        .split('|')
        .forEach((row, y) =>
          [...row].forEach((c, x) => c === '#' && (y === 0 || row[x - 1] !== '#') && s.rect(x + 1, y + 1, 0.5, 0.5, y ? top : WHITE)),
        ),
    );
    return s.outline(1);
  });

export const glyphs: Record<string, Surface[]> = {
  'digits-white': digits(WHITE, R.cream[3]),
  'digits-gold': digits(R.gold[4], R.gold[3]),
  'digits-red': digits(R.red[4], R.red[3]),
  'digits-green': digits(R.leaf[4], R.leaf[3]),
};

// ---- Frames for the interface, cut in nine by the style sheet. One pixel here is one on the screen.

const RIM = 8;
type Paint = (x: number, y: number) => Colour;
interface Edge {
  readonly line: Colour;
  readonly light: Colour;
  readonly dark: Colour;
  /** Sunk into the surface instead of standing out of it. */
  readonly sunk?: boolean;
  /** A small nail in every corner. */
  readonly nail?: Ramp;
}
/** A board with a dark line around it, a bevel inside, and corners taken off. */
function board(inner: number, face: Paint, { line, light, dark, sunk, nail }: Edge): Surface {
  const n = RIM * 2 + inner;
  const s = new Surface(n, n, 1).dots((x, y) => face(x, y));
  const last = n - 1;
  for (let i = 0; i < n; i++) {
    s.dot(i, 0, line).dot(i, last, line).dot(0, i, line).dot(last, i, line);
    if (i < 1 || i > last - 1) continue;
    s.dot(i, last - 1, dark)
      .dot(last - 1, i, dark)
      .dot(i, 1, light)
      .dot(1, i, light);
    if (i < 2 || i > last - 2) continue;
    // The bevel fades into the face over one more step; a sunk board has its shadow at the top.
    s.dot(i, 2, blend(face(i, 2), sunk ? dark : light, 0.45)).dot(2, i, blend(face(2, i), sunk ? dark : light, 0.35));
    s.dot(i, last - 2, blend(face(i, last - 2), sunk ? light : dark, 0.5)).dot(
      last - 2,
      i,
      blend(face(last - 2, i), sunk ? light : dark, 0.4),
    );
  }
  for (const [cx, cy, dx, dy] of [
    [0, 0, 1, 1],
    [last, 0, -1, 1],
    [0, last, 1, -1],
    [last, last, -1, -1],
  ] as const) {
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
    ] as const)
      s.data[(cy + b * dy) * n + cx + a * dx] = CLEAR;
    s.dot(cx + dx, cy + dy, line)
      .dot(cx + 2 * dx, cy + dy, line)
      .dot(cx + dx, cy + 2 * dy, line);
    if (!nail) continue;
    const [x, y] = [cx + (dx > 0 ? 4 : -6), cy + (dy > 0 ? 4 : -6)];
    for (let j = -1; j < 4; j++) for (let i = -1; i < 4; i++) if ((i + 1) * (j + 1) * (3 - i) * (3 - j)) s.dot(x + i, y + j, nail[2]);
    s.dot(x, y, nail[4])
      .dot(x + 1, y, nail[3])
      .dot(x, y + 1, nail[3])
      .dot(x + 2, y + 2, nail[1])
      .dot(x + 1, y + 3, nail[0])
      .dot(x + 2, y + 3, nail[0])
      .dot(x + 3, y + 2, nail[0]);
  }
  return s;
}

const wood = R.wood as Ramp;
const TILE = 96;
/** Noise that meets itself at the far side of a tile, so that a board can be as long as it likes. */
const seamless = (x: number, y: number, wide: number, high: number, seed: number): number => {
  const [cols, rows] = [TILE / wide, TILE / high];
  const [gx, gy] = [(((x - RIM) / wide) % cols) + cols, (((y - RIM) / high) % rows) + rows];
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
  const at = (a: number, b: number): number => hash((ix + a) % cols, (iy + b) % rows, seed);
  const [fx, fy] = [smooth(gx - ix), smooth(gy - iy)];
  return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
};
/** Wood with a long, quiet grain. */
const timber =
  (base: Colour, strength: number, seed: number): Paint =>
  (x, y) => {
    const v = seamless(x, y, 16, 2, seed) * 0.6 + seamless(x, y, 32, 6, seed + 1) * 0.4;
    return v > 0.62
      ? blend(base, wood[2], strength)
      : v > 0.54
        ? blend(base, wood[2], strength * 0.45)
        : v < 0.36
          ? blend(base, INK, strength * 1.1)
          : base;
  };
const parchment =
  (base: Colour): Paint =>
  (x, y) => {
    const v = seamless(x, y, 16, 12, 21) * 0.6 + seamless(x, y, 3, 2, 22) * 0.4;
    return v > 0.64 ? blend(base, WHITE, 0.1) : v < 0.34 ? blend(base, R.cream[1], 0.1) : v < 0.4 ? blend(base, R.cream[1], 0.045) : base;
  };
/** Rounded over from top to bottom: for things to press, which are stretched, not tiled. */
const rounded =
  (ramp: Ramp, middle: number, high = 24): Paint =>
  (_, y) => {
    const t = (y - 2) / (high - 5);
    return blend(
      t < 0.5 ? toneAt(ramp, middle + 0.5) : toneAt(ramp, middle),
      t < 0.5 ? toneAt(ramp, middle) : toneAt(ramp, middle - 0.5),
      t < 0.5 ? t * 2 : t * 2 - 1,
    );
  };
const deep = mix(wood[0], INK, 0.35);
const off = mix(wood[1], wood[0], 0.4);
export const frames: Record<string, Surface> = {
  panel: board(TILE, timber(mix(wood[1], wood[0], 0.55), 0.07, 1), { line: INK, light: wood[2], dark: deep, nail: R.gold }),
  card: board(TILE, timber(mix(wood[1], wood[0], 0.12), 0.09, 5), {
    line: INK,
    light: mix(wood[2], wood[1], 0.15),
    dark: mix(wood[0], INK, 0.2),
  }),
  inset: board(TILE, timber(mix(wood[0], INK, 0.25), 0.05, 9), {
    line: deep,
    light: mix(INK, wood[0], 0.2),
    dark: mix(wood[1], wood[0], 0.4),
    sunk: true,
  }),
  button: board(8, rounded(wood, 2), { line: INK, light: wood[4], dark: wood[0] }),
  'button-hot': board(8, rounded(wood, 2.5), { line: INK, light: R.gold[4], dark: wood[1] }),
  'button-off': board(8, () => off, { line: deep, light: mix(wood[1], wood[2], 0.2), dark: wood[0] }),
  // Paper, for what is told rather than pressed.
  paper: board(TILE, parchment(mix(R.cream[3], R.cream[2], 0.42)), {
    line: mix(R.cream[1], INK, 0.6),
    light: WHITE,
    dark: mix(R.cream[1], R.cream[2], 0.3),
  }),
  gold: board(8, rounded(R.gold, 2), { line: INK, light: R.gold[4], dark: R.gold[1] }),
  'gold-hot': board(8, rounded(R.gold, 2.5), { line: INK, light: WHITE, dark: R.gold[1] }),
};
