import type { SkillId } from './skills.ts';

/** Everything that comes in five tiers, one per region. */
export type MaterialKind = 'log' | 'ore' | 'fish' | 'bar' | 'meal';
export const METAL_NAMES = ['Copper', 'Iron', 'Cobalt', 'Merglass', 'Bellmetal'] as const;

export const MATERIAL_NAMES: Readonly<Record<MaterialKind, readonly string[]>> = {
  log: ['Apple logs', 'Gloamwood logs', 'Amberbark logs', 'Weeping logs', 'Whitepine logs'],
  ore: ['Copper ore', 'Iron ore', 'Cobalt ore', 'Merglass shards', 'Bellmetal ore'],
  fish: ['Minnow', 'Copperfin', 'Steamsnapper', 'Drowned carp', 'Icejack'],
  bar: METAL_NAMES.map((m) => `${m} bar`),
  meal: ['Minnow on toast', 'Smoked copperfin', 'Snapper stew', 'Carp pie', 'Baked icejack'],
};

/** Skill level needed for each tier. */
export const TIER_LEVEL = [1, 15, 30, 45, 60] as const;
export const MEAL_HEALS = [10, 18, 30, 46, 70] as const;

export interface Job {
  readonly skill: SkillId;
  readonly makes: MaterialKind;
  /** Seconds per piece before any bonus. */
  readonly time: number;
  readonly xp: readonly number[];
  readonly verb: string;
  readonly needs?: readonly { kind: MaterialKind; count: number }[];
}

export type JobId = 'wood' | 'mine' | 'fish' | 'smelt' | 'cook';

export const JOBS: Readonly<Record<JobId, Job>> = {
  wood: { skill: 'wood', makes: 'log', time: 3, xp: [8, 17, 34, 65, 120], verb: 'Felling' },
  mine: { skill: 'mine', makes: 'ore', time: 3, xp: [8, 17, 34, 65, 120], verb: 'Mining' },
  fish: { skill: 'fish', makes: 'fish', time: 3, xp: [8, 17, 34, 65, 120], verb: 'Fishing' },
  smelt: {
    skill: 'smith',
    makes: 'bar',
    time: 2.4,
    xp: [9, 19, 38, 72, 130],
    verb: 'Smelting',
    needs: [
      { kind: 'ore', count: 2 },
      { kind: 'log', count: 1 },
    ],
  },
  cook: { skill: 'cook', makes: 'meal', time: 1.8, xp: [8, 17, 34, 65, 120], verb: 'Cooking', needs: [{ kind: 'fish', count: 1 }] },
};

export const FORGE = { bars: 6, time: 6, xp: [50, 110, 220, 420, 780] } as const;

export const materialId = (kind: MaterialKind, tier: number): string => `${kind}-${tier + 1}`;
export function materialName(id: string): string {
  const [kind, tier] = id.split('-') as [MaterialKind, string];
  return MATERIAL_NAMES[kind][Number(tier) - 1] as string;
}
