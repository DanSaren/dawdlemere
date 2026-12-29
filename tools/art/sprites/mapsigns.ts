/** What changes on the map of the world: everything that never does is painted into it. */
import { noise } from '../noise.ts';
import { alpha, R, type Ramp, toneAt, WHITE } from '../palette.ts';
import { FINE, Surface, softly, sprite } from '../surface.ts';

const flat = (c: number): Ramp => [c, c, c, c, c];
const SHADE = alpha(0x14203aff, 0.36);

/** A pennant on a pole, blown to the right. Its colour says how a fight would go. */
const pennant = (ramp: Ramp): Surface =>
  softly(() => {
    const s = new Surface(16, 19, FINE);
    // The shadow goes the way all shadows here go.
    for (let i = 0; i < 9; i++) s.rect(3.5 + i, 17.5 - i * 0.18, 1, 0.75, SHADE);
    s.part((p) => p.rect(2.5, 1.5, 1.25, 16.5, R.wood[2]).rect(2.5, 1.5, 0.5, 16.5, R.wood[4]));
    s.part((p) =>
      p
        .poly(
          [
            [3.75, 2.4],
            [8, 1.6],
            [13.6, 4.4],
            [9.6, 6],
            [14, 8.4],
            [8, 8.8],
            [3.75, 9.8],
          ],
          ramp[2],
        )
        .fill((x, y) => {
          if (!(p.get(x, y) & 255) || x < 3.8) return undefined;
          const fold = Math.sin(x * 1.05 - y * 0.25);
          return toneAt(ramp, 2.3 + fold * 1.2);
        }),
    );
    s.part((p) => p.ball(3.1, 1.4, 1.3, 1.2, R.gold));
    return s;
  });

/** Clouds as thick as they look from above: white on the sunny side, blue underneath, and a shadow on the land. */
const cloud = (w: number, h: number, seed: number): Surface =>
  softly(() => {
    const s = new Surface(w + 8, h + 15, FINE);
    const lumps = Array.from({ length: 9 }, (_, i) => {
      const u = (i + 0.5) / 9;
      return {
        x: w * (0.12 + u * 0.76),
        y: 3 + h * (0.66 - Math.sin(u * Math.PI) * 0.26 + (noise(i * 7, seed, 3, seed) - 0.5) * 0.2),
        r: h * (0.26 + Math.sin(u * Math.PI) * 0.17 + noise(i * 5, seed, 2, seed + 3) * 0.08),
      };
    });
    const thick = (x: number, y: number): number => {
      let best = 0;
      for (const l of lumps) {
        const d = Math.hypot(x - l.x, (y - l.y) * 1.15) / l.r;
        if (d < 1) best = Math.max(best, Math.sqrt(1 - d * d) * l.r);
      }
      return best;
    };
    s.dots((i, j) => (thick(i / FINE - 6, j / FINE - 9) > 1.4 ? alpha(0x14203aff, 0.17) : undefined));
    const ramp: Ramp = [0x6f7fb0ff, 0x9fb0d8ff, 0xc9d6eeff, 0xeef3fbff, 0xffffffff];
    s.dots((i, j) => {
      const [x, y] = [i / FINE, j / FINE];
      const here = thick(x, y);
      if (here <= 0) return undefined;
      const light = (here - thick(x - 1.5, y - 1.8)) * 0.42;
      const low = ((y - 3) / h - 0.6) * 2.2;
      return toneAt(ramp, Math.max(0.4, Math.min(4, 3.1 + light - Math.max(0, low) + (noise(x, y, 3, seed + 9) - 0.5) * 0.5)));
    });
    // A soft rim instead of a line.
    s.dots((i, j) => {
      const [x, y] = [i / FINE, j / FINE];
      const here = thick(x, y);
      return here > 0 && here < 1.5 ? (y > 3 + h * 0.6 ? ramp[1] : ramp[3]) : undefined;
    });
    return s;
  });

/** Lies over a place nobody has the road to yet. */
const mist = (): Surface =>
  softly(() => {
    const s = new Surface(42, 26, FINE);
    s.dots((i, j) => {
      const [x, y] = [i / FINE, j / FINE];
      const d = Math.hypot((x - 21) / 20, (y - 14) / 11);
      const v = 1 - d + (noise(x, y * 1.8, 7, 4) - 0.5) * 0.9;
      if (v < 0.12) return undefined;
      const streak = noise(x * 0.7, y * 3, 4, 8) > 0.5;
      return alpha(streak ? 0xe8eefaff : 0xb4c0dcff, v < 0.28 ? 0.34 : v < 0.46 ? 0.58 : 0.74);
    });
    return s;
  });

export const mapsigns: Record<string, Surface> = {
  'map-flag-0': pennant(R.leaf),
  'map-flag-1': pennant(R.gold),
  'map-flag-2': pennant(R.autumn),
  'map-flag-3': pennant(R.red),
  'map-cloud-0': cloud(50, 26, 3),
  'map-cloud-1': cloud(44, 24, 11),
  'map-cloud-2': cloud(56, 25, 19),
  'map-mist': mist(),
  // Light that falls out of an open door, and a little way over the ground.
  'map-glow': softly(() => {
    const s = new Surface(12, 14, FINE);
    s.ball(6, 11, 5.6, 2.2, flat(alpha(R.gold[3], 0.3)))
      .ball(6, 6.5, 2.7, 4.6, flat(R.copper[2]))
      .ball(6, 7.4, 2.1, 3.7, flat(R.copper[3]))
      .ball(6, 8.4, 1.4, 2.6, flat(R.gold[4]));
    return s;
  }),
  'map-bell': sprite(13, 14, (s) => {
    s.part((p) => p.ball(6.5, 11, 1.6, 1.5, R.wood));
    s.part((p) =>
      p.poly(
        [
          [5.4, 1.4],
          [7.6, 1.4],
          [9.8, 4],
          [10.4, 8],
          [12.4, 10.6],
          [0.6, 10.6],
          [2.6, 8],
          [3.2, 4],
        ],
        R.gold,
      ),
    );
    s.line(4.6, 3.6, 4, 8, WHITE, 0.5);
  }),
  // A board with somebody's face on it.
  'map-notice': sprite(13, 17, (s) => {
    s.part((p) => p.rect(2, 4, 1.5, 12, R.wood[2]).rect(9.5, 4, 1.5, 12, R.wood[1]));
    s.part((p) => p.rect(0.5, 2, 12, 9, R.wood[3]).rect(0.5, 2, 12, 0.5, R.wood[4]));
    s.part((p) => p.rect(2.5, 3, 8, 7, R.cream[3]));
    s.rect(4, 4.5, 5, 1, R.red[2]).rect(5, 6.4, 1, 1, R.wood[1]).rect(7, 6.4, 1, 1, R.wood[1]).rect(5, 8.4, 3, 0.5, R.wood[1]);
  }),
};
