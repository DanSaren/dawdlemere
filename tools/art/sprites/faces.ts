import { type Colour, INK, WHITE } from '../palette.ts';
import type { Surface } from '../surface.ts';

/** Two upright eyes with a glint, the family trait of everything that lives here. */
export function eyes(s: Surface, x: number, y: number, gap: number, tall = 3, wide = 2): void {
  for (const ex of [x, x + gap]) s.rect(ex, y, wide, tall, INK).set(ex, y, WHITE);
}

/** Glowing eyes without pupils, for things made of dark or frost. */
export function embers(s: Surface, x: number, y: number, gap: number, colour: Colour, tall = 2, wide = 2): void {
  for (const ex of [x, x + gap]) s.rect(ex, y, wide, tall, colour);
}
