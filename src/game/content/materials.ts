import type { SkillId } from './skills.ts';

/** Everything that comes in ten tiers, two to a region. */
export const MATERIAL_KINDS = ['log', 'ore', 'bar', 'hide', 'rune', 'fish', 'meal', 'crop', 'potion'] as const;
export type MaterialKind = (typeof MATERIAL_KINDS)[number];
export const METAL_NAMES = [
  'Copper',
  'Pewter',
  'Iron',
  'Mossteel',
  'Cobalt',
  'Embersteel',
  'Merglass',
  'Moonsilver',
  'Bellmetal',
  'Starmetal',
] as const;

export const MATERIAL_NAMES: Readonly<Record<MaterialKind, readonly string[]>> = {
  log: [
    'Apple log',
    'Alder log',
    'Gloamwood log',
    'Hollow oak log',
    'Amberbark log',
    'Cinder ash log',
    'Weeping log',
    'Drowned cypress log',
    'Whitepine log',
    'Bellbirch log',
  ],
  ore: METAL_NAMES.map((m) => (m === 'Merglass' ? 'Merglass shard' : `${m} ore`)),
  bar: METAL_NAMES.map((m) => `${m} bar`),
  hide: [
    'Soft hide',
    'Thorny hide',
    'Dusty hide',
    'Barky hide',
    'Pebbled hide',
    'Sooty hide',
    'Slick hide',
    'Barnacled hide',
    'Frosted hide',
    'Silent hide',
  ],
  rune: [
    'Meadow rune',
    'Brook rune',
    'Gloam rune',
    'Root rune',
    'Kettle rune',
    'Cinder rune',
    'Tide rune',
    'Deep rune',
    'Frost rune',
    'Silent rune',
  ],
  fish: [
    'Minnow',
    'Butterperch',
    'Copperfin',
    'Mosstrout',
    'Steamsnapper',
    'Cinder eel',
    'Drowned carp',
    'Lantern pike',
    'Icejack',
    'Bell sturgeon',
  ],
  meal: [
    'Minnow on toast',
    'Buttered perch',
    'Smoked copperfin',
    'Trout in moss',
    'Snapper stew',
    'Peppered eel',
    'Carp pie',
    'Pike supper',
    'Baked icejack',
    'Sturgeon feast',
  ],
  crop: ['Clover', 'Barley', 'Turnip', 'Wheat', 'Pumpkin', 'Dill', 'Hops', 'Thyme', 'Moonflower', 'Bellflower'],
  potion: [
    'Clover Tonic',
    'Barley Brew',
    'Turnip Tincture',
    'Miller’s Draught',
    'Pumpkin Cordial',
    'Dill Bitters',
    'Dark Hop Elixir',
    'Essence of Thyme',
    'Moonflower Dew',
    'Bellflower Nectar',
  ],
};
export const KIND_NAMES: Readonly<Record<MaterialKind, string>> = {
  log: 'Logs',
  ore: 'Ore',
  bar: 'Bars',
  hide: 'Hides',
  rune: 'Runes',
  fish: 'Fish',
  meal: 'Meals',
  crop: 'Crops',
  potion: 'Potions',
};

export const MEAL_HEALS = [10, 14, 19, 26, 35, 45, 57, 71, 87, 105] as const;

export type JobId = 'wood' | 'mine' | 'fish' | 'rune' | 'tend' | 'smelt' | 'cook' | 'brew';
export interface Job {
  readonly skill: SkillId;
  readonly makes: MaterialKind;
  /** Seconds per piece before any bonus. */
  readonly time: number;
  /** Experience compared with plain gathering. */
  readonly worth: number;
  readonly verb: string;
  readonly needs?: readonly { kind: MaterialKind; count: number }[];
}

export const JOBS: Readonly<Record<JobId, Job>> = {
  wood: { skill: 'wood', makes: 'log', time: 4, worth: 1, verb: 'Felling' },
  mine: { skill: 'mine', makes: 'ore', time: 4, worth: 1, verb: 'Mining' },
  fish: { skill: 'fish', makes: 'fish', time: 4, worth: 1, verb: 'Fishing' },
  rune: { skill: 'magic', makes: 'rune', time: 4, worth: 1, verb: 'Drawing' },
  tend: { skill: 'farm', makes: 'crop', time: 4, worth: 1, verb: 'Tending' },
  smelt: {
    skill: 'smith',
    makes: 'bar',
    time: 4,
    worth: 1.2,
    verb: 'Smelting',
    needs: [
      { kind: 'ore', count: 2 },
      { kind: 'log', count: 1 },
    ],
  },
  cook: { skill: 'cook', makes: 'meal', time: 3, worth: 1, verb: 'Cooking', needs: [{ kind: 'fish', count: 1 }] },
  brew: {
    skill: 'brew',
    makes: 'potion',
    time: 5,
    worth: 2.4,
    verb: 'Brewing',
    needs: [
      { kind: 'crop', count: 2 },
      { kind: 'rune', count: 1 },
    ],
  },
};

/** Experience for one piece of plain work of a tier. */
export const workXp = (tier: number): number => 10 * 1.6 ** tier;
export const jobXp = (job: JobId, tier: number): number => Math.round(workXp(tier) * JOBS[job].worth);

// ---- Tools: one of each, made better tier by tier

export const TOOL_IDS = ['axe', 'pick', 'rod', 'hammer', 'sickle'] as const;
export type ToolId = (typeof TOOL_IDS)[number];
export interface Tool {
  readonly name: string;
  readonly jobs: readonly JobId[];
  readonly text: string;
}
export const TOOLS: Readonly<Record<ToolId, Tool>> = {
  axe: { name: 'Felling Axe', jobs: ['wood'], text: 'Trees fall faster' },
  pick: { name: 'Pickaxe', jobs: ['mine'], text: 'Rocks break faster' },
  rod: { name: 'Fishing Rod', jobs: ['fish'], text: 'Fish bite faster' },
  hammer: { name: 'Smith’s Hammer', jobs: ['smelt'], text: 'Smelting and forging go faster' },
  sickle: { name: 'Sickle', jobs: ['tend'], text: 'Tending goes faster' },
};
/** Each tier of material is this much harder, and each tier of tool this much sharper. */
export const HARDNESS = 1.16;

export const materialId = (kind: MaterialKind, tier: number): string => `${kind}-${tier + 1}`;
export function materialOf(id: string): { kind: MaterialKind; tier: number } {
  const [kind, tier] = id.split('-') as [MaterialKind, string];
  return { kind, tier: Number(tier) - 1 };
}
export function materialName(id: string, count = 1): string {
  const { kind, tier } = materialOf(id);
  const name = MATERIAL_NAMES[kind][tier] as string;
  return count !== 1 && ['log', 'bar', 'hide', 'rune'].includes(kind) ? `${name}s` : name;
}
