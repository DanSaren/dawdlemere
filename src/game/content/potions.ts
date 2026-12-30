import type { StatId } from './items.ts';

/** What a potion does while it lasts. The number grows with Alchemy. */
export interface Potion {
  readonly text: string;
  readonly power: number;
  /** A plain bonus to a figure, or one of the effects the rules know by name. */
  readonly stat?: StatId;
  readonly does?: 'regrow' | 'work' | 'scent' | 'ready';
}
export const POTIONS: readonly Potion[] = [
  { text: 'more health by itself', power: 1.5, does: 'regrow' },
  { text: 'damage', power: 0.1, stat: 'might' },
  { text: 'guard', power: 0.12, stat: 'ward' },
  { text: 'working speed', power: 0.12, does: 'work' },
  { text: 'health', power: 0.14, stat: 'hearty' },
  { text: 'lucky blows', power: 0.06, stat: 'keen' },
  { text: 'elites', power: 0.6, does: 'scent' },
  { text: 'sooner abilities', power: 0.18, does: 'ready' },
  { text: 'luck', power: 0.35, stat: 'luck' },
  { text: 'experience', power: 0.18, stat: 'wisdom' },
];
export const POTION_TIME = 300;
/** Whoever brews at proper strength gets a quarter more out of all of them. */
export const potionPower = (tier: number, level: number, strong = false): number =>
  (POTIONS[tier] as Potion).power * (1 + level * 0.008) * (strong ? 1.25 : 1);
