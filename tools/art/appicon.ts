import { INK, mix, R, toneAt } from './palette.ts';
import { hero } from './sprites/hero.ts';
import { Surface } from './surface.ts';

/** The lamplighter in front of the mere at dusk: 32 units square, full to the edges. */
export function appIcon(): Surface {
  const n = 32;
  // The scenery was laid out on 24.
  const f = n / 24;
  const s = new Surface(n, n).fill((px, py) => {
    const [x, y] = [px / f, py / f];
    const sun = Math.hypot(x + 0.5 - 12, y + 0.5 - 12);
    if (sun < 9.4) return toneAt(R.gold, sun > 8.8 ? 2 : sun > 7.6 ? 2.5 : y < 9 ? 3.5 : 3);
    // Dusk, in bands, with the first few stars.
    if (y < 8 && Math.round(x * 2) % 11 === 4 && Math.round(y * 2) % 7 === 3) return R.teal[4];
    return toneAt(R.teal, Math.min(2, 0.75 + Math.floor((y + 2) / 3) * 0.25));
  });
  s.fill((px, py) => {
    const [x, y] = [px / f, py / f];
    const hill = 18.5 + Math.sin(x / 4.2) * 1.2;
    return y > hill + 1 ? toneAt(R.leaf, y > hill + 3 ? 1.5 : 2) : y > hill ? R.leaf[3] : undefined;
  });
  const front = hero['hero-down'] as Surface;
  s.fill((x, y) => (((x + 0.5 - 16) / 8.5) ** 2 + ((y - 28.6) / 1.8) ** 2 < 1 ? mix(R.leaf[1], INK, 0.3) : undefined));
  return s.stamp(front, 16 - front.w / 2, 29 - front.h);
}

/** Pixels as an SVG, runs of one colour joined. */
export function toSvg(s: Surface): string {
  const paths = new Map<number, string>();
  for (let y = 0; y < s.ph; y++)
    for (let x = 0; x < s.pw; ) {
      const c = s.at(x, y);
      let run = 1;
      while (x + run < s.pw && s.at(x + run, y) === c) run++;
      paths.set(c, `${paths.get(c) ?? ''}M${x} ${y}h${run}v1h-${run}z`);
      x += run;
    }
  const body = [...paths].map(([c, d]) => `<path fill="#${(c >>> 8).toString(16).padStart(6, '0')}" d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.pw} ${s.ph}" shape-rendering="crispEdges"><title>Dawdlemere</title>${body}</svg>\n`;
}
