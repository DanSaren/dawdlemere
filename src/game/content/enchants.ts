import type { Slot, StatId } from './items.ts';

export type EnchantId =
  | 'flame'
  | 'frost'
  | 'storm'
  | 'thirst'
  | 'edge'
  | 'warding'
  | 'vitality'
  | 'thorns'
  | 'haste'
  | 'deftness'
  | 'fortune'
  | 'insight'
  | 'arcana';
export interface Enchant {
  readonly name: string;
  readonly icon: string;
  /** Magic level at which it can be woven. */
  readonly level: number;
  readonly slots: readonly Slot[];
  readonly text: string;
  /** Strength of one rank. */
  readonly per: number;
  /** A plain bonus to a figure; the others have rules of their own. */
  readonly stat?: StatId;
}

const ARMOUR = ['shield', 'head', 'body', 'cloak'] as const;
export const ENCHANTS: Readonly<Record<EnchantId, Enchant>> = {
  edge: { name: 'Keen Edge', icon: 'ench-edge', level: 4, slots: ['weapon'], text: 'more damage', per: 0.05, stat: 'might' },
  warding: { name: 'Warding', icon: 'ench-ward', level: 4, slots: ARMOUR, text: 'more guard', per: 0.04, stat: 'ward' },
  haste: { name: 'Haste', icon: 'ench-haste', level: 10, slots: ['feet', 'hands', 'cloak'], text: 'swifter', per: 0.02, stat: 'swift' },
  vitality: { name: 'Vitality', icon: 'ench-vital', level: 14, slots: ['head', 'body'], text: 'more health', per: 0.03, stat: 'hearty' },
  flame: { name: 'Flame', icon: 'ench-flame', level: 18, slots: ['weapon'], text: 'of every blow burns on', per: 0.09 },
  fortune: { name: 'Fortune', icon: 'ench-luck', level: 22, slots: ['ring', 'amulet'], text: 'more luck', per: 0.06, stat: 'luck' },
  deftness: { name: 'Deftness', icon: 'ench-deft', level: 26, slots: ['hands'], text: 'faster work', per: 0.04, stat: 'craft' },
  thorns: {
    name: 'Thorns',
    icon: 'ench-thorn',
    level: 30,
    slots: ['shield', 'body'],
    text: 'of a blow goes back to whoever hits you',
    per: 0.12,
  },
  frost: { name: 'Frost', icon: 'ench-frost', level: 36, slots: ['weapon'], text: 'slower foes', per: 0.05 },
  insight: {
    name: 'Insight',
    icon: 'ench-mind',
    level: 40,
    slots: ['ring', 'amulet', 'head'],
    text: 'more experience',
    per: 0.03,
    stat: 'wisdom',
  },
  arcana: {
    name: 'Arcana',
    icon: 'ench-arcane',
    level: 46,
    slots: ['ring', 'amulet', 'body'],
    text: 'stronger spells',
    per: 0.06,
    stat: 'arcane',
  },
  thirst: { name: 'Thirst', icon: 'ench-thirst', level: 54, slots: ['weapon'], text: 'of your health back with every blow', per: 0.004 },
  storm: { name: 'Storm', icon: 'ench-storm', level: 62, slots: ['weapon'], text: 'chance of lightning with a blow', per: 0.04 },
};
export const ENCHANT_IDS = Object.keys(ENCHANTS) as EnchantId[];
export const MAX_RANK = 6;
/** The strength a mage of this level can weave. */
export const rankAt = (magic: number): number => Math.min(MAX_RANK, 1 + Math.floor(magic / 16));
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'] as const;

/** What an enchantment of a rank costs on a piece of a tier. */
export const enchantPrice = (tier: number, rank: number): { gold: number; runes: number } => ({
  gold: Math.round(70 * 1.6 ** tier * rank),
  runes: 5 + tier + rank * 3,
});
