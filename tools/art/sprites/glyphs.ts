import { INK, mix, R, type Ramp, WHITE } from '../palette.ts';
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
    return s.outline(1);
  });

export const glyphs: Record<string, Surface[]> = {
  'digits-white': digits(WHITE, R.cream[3]),
  'digits-gold': digits(R.gold[4], R.gold[3]),
  'digits-red': digits(R.red[4], R.red[3]),
  'digits-green': digits(R.leaf[4], R.leaf[3]),
};

/** Frames for the interface, cut in nine and stretched by the style sheet. Drawn at twice the size. */
function frame(face: number, light: number, dark: number, edge: number, notch = 1): Surface {
  const n = 12;
  const s = new Surface(n, n).rect(0, 0, n, n, edge).rect(1, 1, n - 2, n - 2, face);
  s.rect(1, 1, n - 2, 1, light)
    .rect(1, 1, 1, n - 2, light)
    .rect(1, n - 2, n - 2, 1, dark)
    .rect(n - 2, 1, 1, n - 2, dark);
  for (const [x, y] of [
    [0, 0],
    [n - 1, 0],
    [0, n - 1],
    [n - 1, n - 1],
  ] as const)
    for (let i = 0; i < notch; i++) s.data[y * n + x] = 0;
  s.set(1, 1, edge)
    .set(n - 2, 1, edge)
    .set(1, n - 2, edge)
    .set(n - 2, n - 2, edge);
  return new Surface(n * 2, n * 2).fill((x, y) => s.get(x >> 1, y >> 1));
}
const wood = R.wood as Ramp;
const deep = mix(wood[0], INK, 0.35);
export const frames: Record<string, Surface> = {
  panel: frame(mix(wood[1], wood[0], 0.55), wood[2], deep, INK),
  card: frame(mix(wood[1], wood[0], 0.12), mix(wood[2], wood[1], 0.3), mix(wood[0], wood[1], 0.35), INK),
  inset: frame(mix(wood[0], INK, 0.25), mix(INK, wood[0], 0.2), mix(wood[1], wood[0], 0.4), deep),
  button: frame(wood[2], wood[3], wood[1], INK),
  'button-hot': frame(mix(wood[2], wood[3], 0.45), wood[4], wood[1], INK),
  'button-off': frame(mix(wood[1], wood[0], 0.4), mix(wood[1], wood[2], 0.2), wood[0], deep),
  // Paper, for what is told rather than pressed.
  paper: frame(mix(R.cream[3], R.cream[2], 0.42), R.cream[3], mix(R.cream[2], R.cream[1], 0.3), mix(R.cream[1], INK, 0.55)),
  ribbon: frame(R.red[1], R.red[2], R.red[0], INK),
  gold: frame(R.gold[2], R.gold[4], R.gold[1], INK),
  'gold-hot': frame(R.gold[3], WHITE, R.gold[1], INK),
};
