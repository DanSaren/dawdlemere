/**
 * What surfaces are made of. Each texture says how much lighter or darker a
 * point is, in tones of its ramp; `Surface.shade` applies it. Patterns follow
 * the material, in clusters of a few pixels: loose specks only look like dirt.
 */
import { hash, noise } from './noise.ts';

export type Texture = (x: number, y: number) => number;
const step = (v: number, low: number, high: number, amount = 0.5): number => (v < low ? -amount : v > high ? amount : 0);
const cycle = (v: number, n: number): number => ((v % n) + n) % n;

/** Ridges that run up a trunk. */
export const bark =
  (seed = 1): Texture =>
  (x, y) =>
    step(noise(x * 2.6 + noise(x, y, 5, seed) * 2, y * 0.5, 2.4, seed), 0.34, 0.7, 0.75);
/** Long grain, along or across. */
export const grain =
  (across = false, seed = 1): Texture =>
  (x, y) => {
    const [u, v] = across ? [y, x] : [x, y];
    return step(noise(u * 0.35, v * 2.4, 1.7, seed), 0.28, 0.74);
  };
/** Boards with a gap between them. */
export const planks =
  (width: number, across = false, seed = 1): Texture =>
  (x, y) => {
    const [u, v] = across ? [y, x] : [x, y];
    const n = Math.floor(v / width);
    const at = v - n * width;
    return (at < 0.5 ? -1.2 : at < 1 ? 0.5 : 0) + grain(across, seed + n)(x, y) * 0.7 + (hash(n, 3, seed) - 0.5) * 0.7 + u * 0;
  };
/** Chips and hollows of rock. */
export const rock =
  (seed = 1): Texture =>
  (x, y) =>
    step(noise(x + y * 0.4, y - x * 0.25, 2.8, seed) * 0.75 + noise(x, y, 1.2, seed + 1) * 0.25, 0.33, 0.67, 0.6);
/** Courses of cut stone. */
export const bricks =
  (w = 5, h = 3, seed = 1): Texture =>
  (x, y) => {
    const row = Math.floor(y / h);
    const v = y - row * h;
    const across = x + (row % 2) * (w / 2) + 50;
    const n = Math.floor(across / w);
    const u = across - n * w;
    if (v > h - 0.5 || u < 0.5) return -1;
    return (v < 0.5 ? 0.5 : 0) + (hash(n, row, seed) - 0.5) * 1.1;
  };
/** Overlapping scales, or leaves on a round bush. */
export const scales =
  (size = 3, amount = 0.6): Texture =>
  (x, y) => {
    const row = Math.floor(y / (size * 0.7));
    const v = y - row * size * 0.7;
    const u = cycle(x + (row % 2) * (size / 2), size) - size / 2;
    const rim = Math.hypot(u, v) - size * 0.52;
    return rim > 0.35 ? -amount * 0.4 : rim > -0.35 ? -amount : v < size * 0.3 && Math.abs(u) < size * 0.2 ? amount : 0;
  };
/** Tufts of leaves. */
export const foliage =
  (seed = 1, size = 2.6): Texture =>
  (x, y) => {
    const v = noise(x, y * 1.25, size, seed);
    const above = noise(x + 0.5, (y - 0.9) * 1.25, size, seed);
    return v > 0.52 && above <= 0.52 ? 1 : v < 0.4 && above >= 0.4 ? -0.75 : v > 0.7 ? 0.4 : 0;
  };
/** Short hairs that lie along a slant. */
export const fur =
  (seed = 1, slant = 0.6): Texture =>
  (x, y) =>
    step(noise((x + y * slant) * 2.4, y * 0.8, 2, seed), 0.32, 0.7, 0.6);
/** Folds of heavy cloth, falling from a point above. */
export const folds =
  (cx: number, top: number, count = 9, seed = 1): Texture =>
  (x, y) => {
    const a = Math.atan2(x - cx, y - top) * count;
    return Math.sin(a * 2 + noise(x, y, 7, seed) * 1.6) * 0.8;
  };
/** Beaten metal: a few soft dents. */
export const dents =
  (seed = 1): Texture =>
  (x, y) =>
    step(noise(x, y, 2.2, seed), 0.2, 0.82, 0.5);
