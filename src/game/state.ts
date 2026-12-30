import { ABILITY_IDS, type AbilityId, type TreasureId } from './content/abilities.ts';
import type { BagId } from './content/bags.ts';
import type { Item, Kind, Slot } from './content/items.ts';
import { type JobId, TOOL_IDS, type ToolId } from './content/materials.ts';
import type { DeedId, SongId } from './content/secrets.ts';
import { SKILL_IDS, type SkillId } from './content/skills.ts';
import { PATCHES } from './content/village.ts';
import { FIELDS, REGIONS } from './content/world.ts';

export const SAVE_VERSION = 2;

export type Stance = 'bold' | 'even' | 'wary';

/** What the hero has been told to do. One thing at a time. */
export type Task =
  | { readonly kind: 'field'; readonly field: number }
  | { readonly kind: 'dungeon'; readonly region: number }
  | { readonly kind: 'job'; readonly job: JobId; readonly tier: number }
  | { readonly kind: 'forge'; readonly item: Kind; readonly tier: number };

export interface Foe {
  /** The field it belongs to; for guardians, the last field of the region. */
  readonly field: number;
  readonly boss: boolean;
  readonly elite: boolean;
  readonly max: number;
  hp: number;
  swing: number;
  blows: number;
  /** Seconds until a heavy blow lands; 0 when none is coming. */
  windup: number;
  /** Seconds until it has come close enough to hit back. */
  reach: number;
  /** Has not been hit yet, and minds its own business until then. */
  calm?: boolean;
  /** Has hurt the hero already, and has already been cheated of the last blow. */
  landed?: boolean;
  cheated?: boolean;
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
  /** Heavy blows stopped in this fight. */
  held: number;
  /** What was left of the last blow, for whoever comes next. */
  spill: number;
  /** Pieces of work done in a row, and seconds left of a good vein. */
  row: number;
  vein: number;
  /** Has got up again once in this dungeon. */
  risen: boolean;
}

export type BuffId = 'hurry' | 'fortune' | 'bounty' | 'reel' | 'festival' | 'fed';

/** A piece of the field behind the houses. */
export interface Patch {
  /** Tier of the crop, or -1 for bare earth. */
  crop: number;
  /** From 0 to 1. */
  grown: number;
  giant?: boolean;
}

export interface State {
  version: number;
  seed: number;
  /** Seconds this hero has been played. The world stands still while the game is closed. */
  time: number;
  gold: number;
  /** All the gold that ever came in. */
  earned: number;
  xp: Record<SkillId, number>;
  hp: number;
  gear: Partial<Record<Slot, Item>>;
  /** The spell to cast, by its tier; null for the best there are runes for. */
  spell: number | null;
  /** The rune in the staff, and how many casts are left in it. */
  charge: { tier: number; left: number };
  bag: Item[];
  /** Bags earned on top of the first. */
  bags: BagId[];
  nextItem: number;
  stance: Stance;
  bank: Record<string, number>;
  /** Tier of each tool. */
  tools: Record<ToolId, number>;
  task: Task;
  /** The last thing done out of doors, to go back to. */
  last: Task;
  act: Act;
  cooldowns: Partial<Record<AbilityId, number>>;
  auto: Record<AbilityId, boolean>;
  kills: number[];
  bosses: number[];
  elites: number[];
  curios: number[];
  treasures: TreasureId[];

  // ---- Secrets
  spots: string[];
  songs: SongId[];
  /** Seconds until each song works again. */
  rests: Partial<Record<SongId, number>>;
  deeds: DeedId[];
  /** Small counters that only the deeds care about. */
  marks: Record<string, number>;
  /** Where the treasure map in the pocket leads. */
  map: { readonly field: number; readonly x: number; readonly y: number } | null;
  /** Trinkets in the pockets, and all that were ever found. */
  trinkets: Record<string, number>;
  found: string[];
  /** The next foe is an elite: somebody played the right tune. */
  lured: boolean;

  pieces: number;
  bottles: number;
  fairies: number;
  uniques: string[];
  pets: string[];
  pet: string | null;

  // ---- The village
  buildings: Record<string, number>;
  /** Seconds each building is still supplied, and whether it may take from the stores. */
  supply: Record<string, number>;
  feed: Record<string, boolean>;
  patches: Patch[];
  lanterns: number;
  spent: number;
  wishes: string[];

  buffs: Partial<Record<BuffId, number>>;
  /** Potions at work, and those to be opened whenever there is room. */
  flasks: { tier: number; left: number }[];
  drink: number[];
  /** Seconds until a fall can be shrugged off again. */
  phoenix: number;
  wisp: { next: number; left: number };
  bounty: { field: number; need: number; have: number } | null;
  quest: number;
  counts: {
    kills: number;
    elites: number;
    deaths: number;
    crafted: number;
    enchanted: number;
    gathered: number;
    harvested: number;
    cooked: number;
    brewed: number;
    drunk: number;
    wisps: number;
    blocks: number;
    bounties: number;
    festivals: number;
    weak: number;
    cut: number;
    maps: number;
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
  held: 0,
  spill: 0,
  row: 0,
  vein: 0,
  risen: false,
});

const record = <K extends string, V>(keys: readonly K[], value: (k: K) => V): Record<K, V> =>
  Object.fromEntries(keys.map((k) => [k, value(k)])) as Record<K, V>;

export function newState(seed = 1): State {
  const start: Task = { kind: 'field', field: 0 };
  return {
    version: SAVE_VERSION,
    seed,
    time: 0,
    gold: 0,
    earned: 0,
    xp: record(SKILL_IDS, () => 0),
    hp: 30,
    gear: {
      weapon: { id: 1, kind: 'sword', tier: 0, rarity: 0, stats: {} },
      body: { id: 2, kind: 'tunic', tier: 0, rarity: 0, stats: {} },
    },
    spell: null,
    charge: { tier: 0, left: 0 },
    bag: [],
    bags: [],
    nextItem: 3,
    stance: 'even',
    bank: { 'meal-1': 5 },
    tools: record(TOOL_IDS, () => 0),
    task: start,
    last: start,
    act: newAct(),
    cooldowns: {},
    auto: record(ABILITY_IDS, (id) => id !== 'shield'),
    kills: FIELDS.map(() => 0),
    bosses: REGIONS.map(() => 0),
    elites: FIELDS.map(() => 0),
    curios: FIELDS.map(() => 0),
    treasures: [],
    spots: [],
    songs: [],
    rests: {},
    deeds: [],
    marks: {},
    map: null,
    trinkets: {},
    found: [],
    lured: false,
    pieces: 0,
    bottles: 0,
    fairies: 0,
    uniques: [],
    pets: [],
    pet: null,
    buildings: {},
    supply: {},
    feed: {},
    patches: Array.from({ length: PATCHES }, () => ({ crop: -1, grown: 0 })),
    lanterns: 0,
    spent: 0,
    wishes: [],
    buffs: {},
    flasks: [],
    drink: [],
    phoenix: 0,
    wisp: { next: 75, left: 0 },
    bounty: null,
    quest: 0,
    counts: {
      kills: 0,
      elites: 0,
      deaths: 0,
      crafted: 0,
      enchanted: 0,
      gathered: 0,
      harvested: 0,
      cooked: 0,
      brewed: 0,
      drunk: 0,
      wisps: 0,
      blocks: 0,
      bounties: 0,
      festivals: 0,
      weak: 0,
      cut: 0,
      maps: 0,
    },
    options: { salvage: 0, repeat: false },
  };
}
