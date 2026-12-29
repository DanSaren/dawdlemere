/**
 * The one palette of Dawdlemere. A ramp runs from outline to highlight:
 * [outline, shadow, base, light, highlight]. Shadows lean to violet and
 * highlights to yellow, so everything looks lit by the same late sun.
 */
export type Colour = number;
export type Ramp = readonly [Colour, Colour, Colour, Colour, Colour];

const hex = (s: string): Colour => (Number.parseInt(s, 16) * 256 + 255) >>> 0;
const ramp = (s: string): Ramp => s.split(' ').map(hex) as unknown as Ramp;

export const CLEAR: Colour = 0;
export const INK = hex('1c1726');
export const WHITE = hex('fffdf0');

export const R = {
  leaf: ramp('1d3335 2c5c3f 4a8a45 7fb850 c2dc6e'),
  pine: ramp('17263a 1f4648 2f6a55 4f9268 8cc080'),
  moss: ramp('2b3022 4a5530 6f7d3c 9ba850 cfd07c'),
  autumn: ramp('4a1f2a 87392f c0622f e59a42 f8d36f'),
  teal: ramp('152f48 1f5566 2f8585 5ab8a0 a8e2c0'),
  blue: ramp('1d2250 2c4690 3f74c0 62aee0 b3e5f0'),
  violet: ramp('2a1c45 4c2f73 7a4aa5 b077cc e4b8e8'),
  red: ramp('40152b 7a2236 b8383c e26850 f7ac7c'),
  copper: ramp('45201f 84412a c0703a e8a450 fbdc8c'),
  gold: ramp('553018 95601f d29b2d f3cd4c fdf2a6'),
  wood: ramp('2c1a1e 4f3029 7a4f37 a97a4f d6b07a'),
  bark: ramp('241a24 41303a 65504c 8d7462 b99f7e'),
  stone: ramp('25273a 454a60 71788c a5adb8 dfe4e2'),
  iron: ramp('272a40 4b5470 7d8aa3 b3c0cc eef4f2'),
  slate: ramp('1e2036 343a56 525c78 7884a0 a9b6c6'),
  skin: ramp('5c2e2c b06a4c e4a47a f8d2a6 fff0d0'),
  cream: ramp('5a4540 a58a6c dcc79c f4e8c8 fffbe8'),
  ice: ramp('33406e 5f86b6 92c2de cdeaf0 ffffff'),
  bone: ramp('4a3c44 8e7f78 c8bba4 ece2c8 fffbea'),
  pink: ramp('55234a 94406a d06c8a f0a0a8 fcd6cc'),
  night: ramp('100f20 1c1b36 2c2c52 444674 6a6e9c'),
  hair: ramp('2a1620 4a2a26 744330 9c6540 c8925c'),
  pewter: ramp('2e2832 58505c 8c8288 bab0ae ece4d8'),
  mint: ramp('1c2e26 3a5c3c 648f4e 9ac468 e2f0a4'),
  moon: ramp('32264a 685892 a090ca cfc4ea fbf4ff'),
  star: ramp('14112a 2a2552 4a4390 8d83da fdf2a6'),
} as const satisfies Record<string, Ramp>;

/** Metals of the ten tiers, in order. Gear, tools, ores and bars take their colours from here. */
export const METALS: readonly Ramp[] = [R.copper, R.pewter, R.iron, R.mint, R.blue, R.red, R.teal, R.moon, R.gold, R.star];

// ---- Between the five colours of a ramp lie four more, so that a curve can turn from light to shade in small steps

const channels = (c: Colour): [number, number, number] => [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255];

export function mix(a: Colour, b: Colour, t: number): Colour {
  const [ar, ag, ab] = channels(a);
  const [br, bg, bb] = channels(b);
  const f = (x: number, y: number): number => Math.round(x + (y - x) * t);
  return ((f(ar, br) << 24) | (f(ag, bg) << 16) | (f(ab, bb) << 8) | 255) >>> 0;
}

export const alpha = (c: Colour, a: number): Colour => ((c & 0xffffff00) | Math.round(a * 255)) >>> 0;

// Colours are blended the way the eye sees them, or the steps in between would turn grey.
type Lab = [number, number, number];
const toLab = (c: Colour): Lab => {
  const [r, g, b] = channels(c).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as Lab;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const fromLab = ([L, a, b]: Lab): Colour => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const out = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => {
    const c = Math.max(0, Math.min(1, v));
    return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
  }) as Lab;
  return ((out[0] << 24) | (out[1] << 16) | (out[2] << 8) | 255) >>> 0;
};
/** A blend that keeps its colour: a little richer in the middle than a straight mix. */
export function blend(a: Colour, b: Colour, t: number): Colour {
  if (a === b) return a;
  const [p, q] = [toLab(a), toLab(b)];
  const rich = 1 + 0.12 * Math.sin(t * Math.PI);
  return fromLab([p[0] + (q[0] - p[0]) * t, (p[1] + (q[1] - p[1]) * t) * rich, (p[2] + (q[2] - p[2]) * t) * rich]);
}

const nine = new Map<Ramp, Colour[]>();
/** Violet and yellow have only grey between them, so starmetal goes by way of pale lilac. */
const STEPS: ReadonlyMap<Ramp, readonly [number, Colour]> = new Map([[R.star, [7, hex('cdbef4')]]]);
/** All nine tones of a ramp, from outline to highlight. */
export function tones(ramp: Ramp): Colour[] {
  let all = nine.get(ramp);
  if (!all) {
    all = Array.from({ length: 9 }, (_, i) =>
      i % 2 ? blend(ramp[(i - 1) / 2] as Colour, ramp[(i + 1) / 2] as Colour, 0.5) : (ramp[i / 2] as Colour),
    );
    const step = STEPS.get(ramp);
    if (step) all[step[0]] = step[1];
    nine.set(ramp, all);
  }
  return all;
}
const home = new Map<Colour, readonly [Ramp, number]>();
const edges = new Map<Ramp, Colour>();
/** The dark line around a thing: nearly ink, with a memory of the colour inside. */
function edgeOf(ramp: Ramp): Colour {
  let edge = edges.get(ramp);
  if (!edge) {
    edge = mix(ramp[0], INK, 0.6);
    edges.set(ramp, edge);
    if (!home.has(edge)) home.set(edge, [ramp, -1]);
  }
  return edge;
}
/** The tone at a place between 0 and 4, in half steps. Below that lies only the outline. */
export const toneAt = (ramp: Ramp, at: number): Colour =>
  at < 0 ? edgeOf(ramp) : (tones(ramp)[Math.min(8, Math.round(at * 2))] as Colour);
for (const r of Object.values(R)) tones(r).forEach((c, i) => home.has(c) || home.set(c, [r, i / 2]));

/** Which ramp a colour belongs to, and where on it. A colour from nowhere gets a ramp of its own: violet shade, warm light. */
export function placeOf(c: Colour): readonly [Ramp, number] {
  let at = home.get(c);
  if (!at) {
    const own: Ramp = [blend(c, INK, 0.74), blend(c, 0x2a2350ff, 0.36), c, blend(c, 0xfff0b8ff, 0.24), blend(c, 0xfffbe6ff, 0.5)];
    at = [own, 2];
    home.set(c, at);
  }
  return at;
}
/** What nothing may shine on: ink and plain white are signs, not surfaces. */
export const isSign = (c: Colour): boolean => c === INK || c === WHITE;
