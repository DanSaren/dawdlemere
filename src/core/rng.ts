/** Random numbers from a seed that lives in the save, so a loaded game goes on exactly as it would have. */
export interface Seeded {
  seed: number;
}

export function random(state: Seeded): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(state.seed ^ (state.seed >>> 15), 1 | state.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const chance = (state: Seeded, p: number): boolean => random(state) < p;
export const between = (state: Seeded, low: number, high: number): number => low + random(state) * (high - low);
export const whole = (state: Seeded, low: number, high: number): number => Math.floor(between(state, low, high + 1));
export const pick = <T>(state: Seeded, list: readonly T[]): T => list[Math.floor(random(state) * list.length)] as T;

/** Picks an index with the given weights. */
export function weighted(state: Seeded, weights: readonly number[]): number {
  let roll = random(state) * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i] as number;
    if (roll < 0) return i;
  }
  return weights.length - 1;
}
