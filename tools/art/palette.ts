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

const channels = (c: Colour): [number, number, number] => [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255];

export function mix(a: Colour, b: Colour, t: number): Colour {
  const [ar, ag, ab] = channels(a);
  const [br, bg, bb] = channels(b);
  const f = (x: number, y: number): number => Math.round(x + (y - x) * t);
  return ((f(ar, br) << 24) | (f(ag, bg) << 16) | (f(ab, bb) << 8) | 255) >>> 0;
}

export const alpha = (c: Colour, a: number): Colour => ((c & 0xffffff00) | Math.round(a * 255)) >>> 0;
