import { INK, mix, R } from './palette.ts';
import { hero } from './sprites/hero.ts';
import { Surface } from './surface.ts';

/** The lamplighter in front of the mere at dusk: 24 pixels square, full to the edges. */
export function appIcon(): Surface {
  const n = 24;
  const s = new Surface(n, n).fill((x, y) => {
    const sun = Math.hypot(x + 0.5 - 12, y + 0.5 - 12);
    if (sun < 9.4) return sun < 8.4 ? R.gold[3] : R.gold[2];
    return y < 6 ? R.teal[1] : y < 12 ? mix(R.teal[1], R.teal[2], 0.5) : R.teal[2];
  });
  s.fill((x, y) => {
    const hill = 18.5 + Math.sin(x / 4.2) * 1.2;
    return y > hill + 1 ? R.leaf[2] : y > hill ? R.leaf[3] : undefined;
  });
  const [front] = hero['hero-down'] as Surface[];
  s.fill((x, y) => (((x + 0.5 - 12) / 8) ** 2 + ((y - 21.5) / 1.6) ** 2 < 1 ? mix(R.leaf[1], INK, 0.3) : undefined));
  return s.stamp(front as Surface, 4, 2);
}

/** Pixels as an SVG, runs of one colour joined. */
export function toSvg(s: Surface): string {
  const paths = new Map<number, string>();
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; ) {
      const c = s.get(x, y);
      let run = 1;
      while (x + run < s.w && s.get(x + run, y) === c) run++;
      paths.set(c, `${paths.get(c) ?? ''}M${x} ${y}h${run}v1h-${run}z`);
      x += run;
    }
  const body = [...paths].map(([c, d]) => `<path fill="#${(c >>> 8).toString(16).padStart(6, '0')}" d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.w} ${s.h}" shape-rendering="crispEdges"><title>Dawdlemere</title>${body}</svg>\n`;
}
