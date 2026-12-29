import { blend, type Colour, INK, mix, R, WHITE } from '../palette.ts';
import type { Surface } from '../surface.ts';

/** Two upright eyes with a glint, the family trait of everything that lives here. */
export function eyes(s: Surface, x: number, y: number, gap: number, tall = 3, wide = 2): void {
  for (const ex of [x, x + gap]) {
    s.rect(ex, y, wide, tall, INK).set(ex, y, WHITE);
    // A second, softer light from below, and lids that are not quite square.
    if (wide > 1)
      s.detail(() => {
        const deep = mix(INK, R.violet[2], 0.42);
        s.rect(ex, y + tall - 1, wide, 0.5, deep);
        s.rect(ex + wide - 0.5, y + tall - 1, 0.5, 0.5, mix(INK, R.blue[3], 0.55));
        if (wide > 2) s.rect(ex, y + 1, 1, 1, WHITE).rect(ex + wide - 1.5, y + tall - 2, 1, 1, mix(INK, R.blue[3], 0.6));
      });
  }
}

/** Glowing eyes without pupils, for things made of dark or frost. */
export function embers(s: Surface, x: number, y: number, gap: number, colour: Colour, tall = 2, wide = 2): void {
  for (const ex of [x, x + gap]) {
    s.rect(ex, y, wide, tall, colour);
    s.detail(() => {
      s.rect(ex, y, wide, 0.5, blend(colour, WHITE, 0.6)).rect(ex, y + tall - 0.5, wide, 0.5, blend(colour, INK, 0.35));
      if (wide > 1) s.rect(ex + 0.5, y + 0.5, wide - 1, Math.max(0.5, tall - 1), blend(colour, WHITE, 0.75));
      // What glows lights up the dark around it.
      for (const [dx, dy, w, h] of [
        [-0.5, 0, 0.5, tall],
        [wide, 0, 0.5, tall],
        [0, -0.5, wide, 0.5],
        [0, tall, wide, 0.5],
      ] as const)
        s.rect(ex + dx, y + dy, w, h, ((colour & 0xffffff00) | 90) >>> 0);
    });
  }
}
