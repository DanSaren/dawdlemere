import { ABILITY_IDS, type AbilityId } from './content/abilities.ts';
import type { FittingId, Item, Kind, Slot } from './content/items.ts';
import { FITTING_IDS } from './content/items.ts';
import { SKILL_IDS, type SkillId } from './content/skills.ts';
import { FIELDS, REGIONS } from './content/world.ts';

export const SAVE_VERSION = 1;
export const BAG_SIZE = 28;

export type Stance = 'bold' | 'even' | 'wary';

/** What the hero has been told to do. One thing at a time. */
export type Task =
  | { readonly kind: 'field'; readonly field: number }
  | { readonly kind: 'dungeon'; readonly region: number }
  | { readonly kind: 'job'; readonly job: 'wood' | 'mine' | 'fish' | 'smelt' | 'cook'; readonly tier: number }
  | { readonly kind: 'forge'; readonly item: Kind; readonly tier: number };

export interface Foe {
  /** The field it belongs to; for guardians, the last field of the region. */
  readonly field: number;
  readonly boss: boolean;
  readonly max: number;
  hp: number;
  swing: number;
  blows: number;
  /** Seconds until a heavy blow lands; 0 when none is coming. */
  windup: number;
  stun: number;
  burn: number;
  burnPower: number;
}

export interface Act {
  phase: 'walk' | 'fight' | 'work' | 'open' | 'down';
  left: number;
  total: number;
  step: number;
  /** Counts everything met, so that a view can tell a new foe from the last one. */
  met: number;
  foe: Foe | null;
  swing: number;
  shield: number;
  pause: number;
  chew: number;
  blows: number;
}

export type BuffId = 'hurry' | 'fortune' | 'bounty';

export interface State {
  version: number;
  seed: number;
  /** Seconds this hero has lived, played or not. */
  time: number;
  /** When it was saved, in milliseconds since 1970. */
  saved: number;
  gold: number;
  xp: Record<SkillId, number>;
  hp: number;
  gear: Partial<Record<Slot, Item>>;
  bag: Item[];
  nextItem: number;
  stance: Stance;
  bank: Record<string, number>;
  fittings: Record<FittingId, number>;
  task: Task;
  /** The last thing done out of doors, to go back to. */
  last: Task;
  act: Act;
  cooldowns: Partial<Record<AbilityId, number>>;
  auto: Record<AbilityId, boolean>;
  kills: number[];
  bosses: number[];
  curios: number[];
  treasures: AbilityId[];
  secrets: number[];
  pieces: number;
  bottles: number;
  fairies: number;
  uniques: string[];
  pets: string[];
  pet: string | null;
  buildings: Record<string, number>;
  /** Improvements done, per building. */
  works: Record<string, number>;
  /** Gold the village and the hero made since the last festival. */
  earned: number;
  lanterns: number;
  spent: number;
  perks: string[];
  buffs: Partial<Record<BuffId, number>>;
  wisp: { next: number; left: number };
  bounty: { field: number; need: number; have: number } | null;
  quest: number;
  counts: {
    kills: number;
    deaths: number;
    crafted: number;
    gathered: number;
    cooked: number;
    wisps: number;
    blocks: number;
    bounties: number;
    festivals: number;
    weak: number;
    cut: number;
  };
  options: { salvage: number; repeat: boolean };
}

export const newAct = (): Act => ({
  phase: 'walk',
  left: 1,
  total: 1,
  step: 0,
  met: 0,
  foe: null,
  swing: 0,
  shield: 0,
  pause: 0,
  chew: 0,
  blows: 0,
});

const record = <K extends string, V>(keys: readonly K[], value: (k: K) => V): Record<K, V> =>
  Object.fromEntries(keys.map((k) => [k, value(k)])) as Record<K, V>;

export function newState(seed = 1): State {
  const start: Task = { kind: 'field', field: 0 };
  return {
    version: SAVE_VERSION,
    seed,
    time: 0,
    saved: 0,
    gold: 0,
    xp: record(SKILL_IDS, () => 0),
    hp: 30,
    gear: {
      weapon: { id: 1, kind: 'sword', level: 1, rarity: 0, stats: {} },
      tunic: { id: 2, kind: 'tunic', level: 1, rarity: 0, stats: {} },
    },
    bag: [],
    nextItem: 3,
    stance: 'even',
    bank: { 'meal-1': 5 },
    fittings: record(FITTING_IDS, () => 0),
    task: start,
    last: start,
    act: newAct(),
    cooldowns: {},
    auto: record(ABILITY_IDS, (id) => id !== 'shield'),
    kills: FIELDS.map(() => 0),
    bosses: REGIONS.map(() => 0),
    curios: FIELDS.map(() => 0),
    treasures: [],
    secrets: [],
    pieces: 0,
    bottles: 0,
    fairies: 0,
    uniques: [],
    pets: [],
    pet: null,
    buildings: {},
    works: {},
    earned: 0,
    lanterns: 0,
    spent: 0,
    perks: [],
    buffs: {},
    wisp: { next: 75, left: 0 },
    bounty: null,
    quest: 0,
    counts: { kills: 0, deaths: 0, crafted: 0, gathered: 0, cooked: 0, wisps: 0, blocks: 0, bounties: 0, festivals: 0, weak: 0, cut: 0 },
    options: { salvage: 0, repeat: false },
  };
}
