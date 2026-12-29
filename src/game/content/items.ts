import type { EnchantId } from './enchants.ts';
import type { MaterialKind } from './materials.ts';
import type { SkillId } from './skills.ts';

export const SLOTS = ['weapon', 'shield', 'head', 'body', 'hands', 'feet', 'cloak', 'ring', 'amulet'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAMES: Readonly<Record<Slot, string>> = {
  weapon: 'Weapon',
  shield: 'Shield',
  head: 'Head',
  body: 'Body',
  hands: 'Hands',
  feet: 'Feet',
  cloak: 'Cloak',
  ring: 'Ring',
  amulet: 'Amulet',
};
export const KINDS = [
  'sword',
  'axe',
  'hammer',
  'spear',
  'dagger',
  'staff',
  'shield',
  'helm',
  'hood',
  'hat',
  'plate',
  'tunic',
  'robe',
  'gloves',
  'boots',
  'cloak',
  'ring',
  'amulet',
] as const;
export type Kind = (typeof KINDS)[number];

export const STAT_IDS = ['might', 'ward', 'keen', 'swift', 'arcane', 'luck', 'greed', 'wisdom', 'hearty', 'craft'] as const;
export type StatId = (typeof STAT_IDS)[number];
export type Stats = Record<StatId, number>;

export type Recipe = Partial<Record<MaterialKind, number>>;
export interface KindInfo {
  readonly slot: Slot;
  readonly name: string;
  readonly power?: number;
  readonly guard?: number;
  /** Seconds between blows. */
  readonly swing?: number;
  /** What this kind always does, whatever else is on it. */
  readonly innate?: Partial<Stats>;
  readonly trait?: string;
  /** Made of metal: the share of all magic damage it swallows. */
  readonly metal?: number;
  /** The skill whose level decides whether it can be worn. */
  readonly needs?: SkillId;
  readonly recipe: Recipe;
}

export const KIND: Readonly<Record<Kind, KindInfo>> = {
  sword: { slot: 'weapon', name: 'Sword', power: 1.04, swing: 1.4, needs: 'attack', trait: 'Balanced', recipe: { bar: 5, log: 1 } },
  axe: {
    slot: 'weapon',
    name: 'Battle Axe',
    power: 1.33,
    swing: 1.85,
    needs: 'attack',
    trait: 'Lucky blows hit half as hard again',
    recipe: { bar: 5, log: 2 },
  },
  hammer: {
    slot: 'weapon',
    name: 'Hammer',
    power: 1.62,
    swing: 2.3,
    needs: 'attack',
    trait: 'One blow in ten stuns',
    recipe: { bar: 6, log: 2 },
  },
  spear: {
    slot: 'weapon',
    name: 'Spear',
    power: 0.84,
    swing: 1.2,
    needs: 'attack',
    trait: '15% more damage to guardians and elites',
    recipe: { bar: 3, log: 5 },
  },
  dagger: {
    slot: 'weapon',
    name: 'Dagger',
    power: 0.56,
    swing: 0.85,
    needs: 'attack',
    innate: { keen: 0.08 },
    trait: 'Quick and lucky',
    recipe: { bar: 3, hide: 2 },
  },
  staff: {
    slot: 'weapon',
    name: 'Staff',
    power: 1.12,
    swing: 1.7,
    needs: 'magic',
    innate: { arcane: 0.3 },
    trait: 'Casts spells from afar',
    recipe: { log: 6, rune: 5 },
  },
  shield: { slot: 'shield', name: 'Shield', guard: 0.26, needs: 'defence', metal: 0.15, recipe: { bar: 4, log: 4 } },
  helm: {
    slot: 'head',
    name: 'Helm',
    guard: 0.21,
    needs: 'defence',
    innate: { swift: -0.01 },
    trait: 'Heavy',
    metal: 0.15,
    recipe: { bar: 5 },
  },
  hood: { slot: 'head', name: 'Hood', guard: 0.17, needs: 'defence', innate: { keen: 0.01 }, trait: 'Light', recipe: { hide: 5 } },
  hat: {
    slot: 'head',
    name: 'Wizard’s Hat',
    guard: 0.12,
    needs: 'magic',
    innate: { arcane: 0.1 },
    trait: 'Cloth',
    recipe: { hide: 2, rune: 4 },
  },
  plate: {
    slot: 'body',
    name: 'Plate',
    guard: 0.38,
    needs: 'defence',
    innate: { swift: -0.03 },
    trait: 'Heavy',
    metal: 0.3,
    recipe: { bar: 9 },
  },
  tunic: {
    slot: 'body',
    name: 'Tunic',
    guard: 0.31,
    needs: 'defence',
    innate: { swift: 0.02 },
    trait: 'Light',
    recipe: { hide: 7, bar: 1 },
  },
  robe: { slot: 'body', name: 'Robe', guard: 0.22, needs: 'magic', innate: { arcane: 0.2 }, trait: 'Cloth', recipe: { hide: 4, rune: 6 } },
  gloves: { slot: 'hands', name: 'Gloves', guard: 0.09, needs: 'defence', recipe: { hide: 4 } },
  boots: { slot: 'feet', name: 'Boots', guard: 0.09, needs: 'defence', recipe: { hide: 3, bar: 1 } },
  cloak: { slot: 'cloak', name: 'Cloak', guard: 0.08, needs: 'defence', recipe: { hide: 5 } },
  ring: { slot: 'ring', name: 'Ring', recipe: { bar: 2, rune: 2 } },
  amulet: { slot: 'amulet', name: 'Amulet', recipe: { bar: 2, rune: 3 } },
};

export const RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'] as const;
export type Rarity = 0 | 1 | 2 | 3 | 4;
export const RARITY_POWER = [1, 1.12, 1.26, 1.42, 1.62] as const;
/** How much stronger each tier is than the one before. */
export const TIER_STEP = 1.5;

export interface StatInfo {
  readonly name: string;
  readonly text: string;
  readonly prefix: string;
  readonly suffix: string;
  /** Size of one roll on a piece of the first tier. */
  readonly roll: number;
}

export const STATS: Readonly<Record<StatId, StatInfo>> = {
  might: { name: 'Might', text: 'damage', prefix: 'Stout', suffix: 'of the Ox', roll: 0.04 },
  ward: { name: 'Ward', text: 'guard', prefix: 'Sturdy', suffix: 'of the Tortoise', roll: 0.05 },
  keen: { name: 'Keenness', text: 'chance of a lucky blow', prefix: 'Keen', suffix: 'of the Heron', roll: 0.02 },
  swift: { name: 'Swiftness', text: 'faster blows and steps', prefix: 'Nimble', suffix: 'of the Hare', roll: 0.02 },
  arcane: { name: 'Arcana', text: 'magic damage', prefix: 'Humming', suffix: 'of the Moth', roll: 0.07 },
  luck: { name: 'Luck', text: 'more and better finds', prefix: 'Lucky', suffix: 'of the Wren', roll: 0.05 },
  greed: { name: 'Greed', text: 'gold from foes', prefix: 'Gilded', suffix: 'of the Magpie', roll: 0.08 },
  wisdom: { name: 'Wisdom', text: 'experience', prefix: 'Learned', suffix: 'of the Owl', roll: 0.025 },
  hearty: { name: 'Heartiness', text: 'health', prefix: 'Hearty', suffix: 'of the Bear', roll: 0.035 },
  craft: { name: 'Deftness', text: 'working speed', prefix: 'Deft', suffix: 'of the Beaver', roll: 0.03 },
};

export interface Item {
  readonly id: number;
  readonly kind: Kind;
  /** 0 to 9. */
  readonly tier: number;
  readonly rarity: Rarity;
  readonly stats: Partial<Stats>;
  readonly unique?: string;
  enchant?: { id: EnchantId; rank: number };
  locked?: boolean;
}

/** One legendary piece does one thing nothing else does. */
export const PERKS = {
  beam: 'With full hearts, blows hit 40% harder',
  echo: 'One blow in five lands twice',
  thorns: 'Whatever hits you is hit back',
  stride: 'Walks to the next foe in half the time',
  feast: 'Meals heal twice as much',
  glow: 'Wisps come twice as often',
  hourglass: 'Abilities return 30% sooner',
  gamble: 'Lucky blows hit three times as hard, not twice',
  toll: 'Every tenth blow stuns',
  leech: 'Every blow mends a sliver of heart',
  ember: 'Blows leave a small fire behind',
  giant: 'A quarter more damage to guardians and elites',
  plenty: 'One in six things gathered comes with another',
  scent: 'Elites are half as common again',
  miser: 'One foe in ten carries five times the gold',
  phoenix: 'Every few minutes, falling over does not count',
  mirror: 'Blocked blows strike back three times as hard',
  storm: 'Every seventh blow brings lightning',
  archmage: 'Spells return in half the time',
  garden: 'Crops grow a third faster',
  chef: 'Nothing ever burns',
  errand: 'All work goes 15% faster',
  bulwark: 'Below half your hearts, 40% more guard',
  finisher: 'Foes on their last fifth take double damage',
  scholar: 'Easy work teaches as if it were new for ten levels longer',
  packrat: 'Trinkets turn up three times as often',
  cartographer: 'Treasure maps turn up twice as often',
  sleepless: 'Hearts mend three times as fast between fights',
} as const;
export type PerkId = keyof typeof PERKS;

export interface Unique {
  readonly name: string;
  readonly kind: Kind;
  /** Who has it: a guardian, anything in a region, one named elite, or the end of a treasure map. */
  readonly from: 'boss' | 'region' | 'elite' | 'map';
  /** Region for guardians and regions, field for elites. */
  readonly at: number;
  readonly tier: number;
  readonly perk: PerkId;
  readonly stats: Partial<Stats>;
  readonly text: string;
}

export const UNIQUES: Readonly<Record<string, Unique>> = {
  // ---- Guardians
  peeler: {
    name: 'The Royal Peeler',
    kind: 'sword',
    from: 'boss',
    at: 0,
    tier: 1,
    perk: 'beam',
    stats: { might: 0.1, keen: 0.04 },
    text: 'The king was right to be nervous.',
  },
  thimble: {
    name: 'Nan’s Thimble',
    kind: 'ring',
    from: 'boss',
    at: 1,
    tier: 3,
    perk: 'echo',
    stats: { keen: 0.05, swift: 0.05 },
    text: 'Every stitch, twice.',
  },
  stovelid: {
    name: 'The Stove Lid',
    kind: 'shield',
    from: 'boss',
    at: 2,
    tier: 5,
    perk: 'thorns',
    stats: { ward: 0.16, hearty: 0.08 },
    text: 'Handle with a cloth.',
  },
  lure: {
    name: 'The Little Light',
    kind: 'amulet',
    from: 'boss',
    at: 3,
    tier: 7,
    perk: 'leech',
    stats: { hearty: 0.1, greed: 0.2 },
    text: 'Do not follow it. Wear it.',
  },
  hourcoat: {
    name: 'Coat of Small Hours',
    kind: 'robe',
    from: 'boss',
    at: 4,
    tier: 9,
    perk: 'hourglass',
    stats: { ward: 0.2, arcane: 0.3 },
    text: 'Always five minutes early.',
  },
  // ---- Anything in a region, once in a very long while
  clogs: {
    name: 'Miller’s Good Clogs',
    kind: 'boots',
    from: 'region',
    at: 0,
    tier: 1,
    perk: 'stride',
    stats: { swift: 0.05, luck: 0.08 },
    text: 'Good for another hundred miles.',
  },
  foxfire: {
    name: 'Foxfire Hood',
    kind: 'hood',
    from: 'region',
    at: 1,
    tier: 3,
    perk: 'glow',
    stats: { luck: 0.14, wisdom: 0.05 },
    text: 'Small lights find it interesting.',
  },
  ladle: {
    name: 'Quarry Cook’s Ladle',
    kind: 'hammer',
    from: 'region',
    at: 2,
    tier: 5,
    perk: 'feast',
    stats: { might: 0.1, hearty: 0.1 },
    text: 'Nobody ever asked for less.',
  },
  ferrypole: {
    name: 'Ferryman’s Pole',
    kind: 'spear',
    from: 'region',
    at: 3,
    tier: 7,
    perk: 'toll',
    stats: { might: 0.12, swift: 0.06 },
    text: 'He will want it back.',
  },
  clapper: {
    name: 'The Sixth Bell’s Clapper',
    kind: 'hammer',
    from: 'region',
    at: 4,
    tier: 9,
    perk: 'gamble',
    stats: { might: 0.18, keen: 0.08 },
    text: 'There were only ever five bells.',
  },
  // ---- Named elites
  jelly: {
    name: 'Wobbles’ Better Half',
    kind: 'cloak',
    from: 'elite',
    at: 0,
    tier: 1,
    perk: 'miser',
    stats: { greed: 0.2, luck: 0.05 },
    text: 'It still quivers when you laugh.',
  },
  hugger: {
    name: 'The Unhugged',
    kind: 'gloves',
    from: 'elite',
    at: 1,
    tier: 1,
    perk: 'finisher',
    stats: { might: 0.06, keen: 0.03 },
    text: 'Quills on the inside, sadly.',
  },
  trowel: {
    name: 'Fernanda’s Own Trowel',
    kind: 'dagger',
    from: 'elite',
    at: 2,
    tier: 2,
    perk: 'garden',
    stats: { swift: 0.06, craft: 0.08 },
    text: 'She repotted herself with it. Twice.',
  },
  truffle: {
    name: 'Sir Truffle’s Cap',
    kind: 'hat',
    from: 'elite',
    at: 3,
    tier: 2,
    perk: 'scholar',
    stats: { wisdom: 0.08, arcane: 0.12 },
    text: 'Smells of damp books.',
  },
  question: {
    name: 'The Burning Question',
    kind: 'staff',
    from: 'elite',
    at: 4,
    tier: 3,
    perk: 'ember',
    stats: { arcane: 0.2, keen: 0.05 },
    text: 'Why?',
  },
  knot: {
    name: 'Grandfather’s Elbow',
    kind: 'shield',
    from: 'elite',
    at: 5,
    tier: 3,
    perk: 'mirror',
    stats: { ward: 0.14, hearty: 0.05 },
    text: 'He was using that.',
  },
  maud: {
    name: 'Maud’s Opinion',
    kind: 'plate',
    from: 'elite',
    at: 6,
    tier: 4,
    perk: 'bulwark',
    stats: { ward: 0.18, hearty: 0.06 },
    text: 'It cannot be changed, only worn.',
  },
  ashes: {
    name: 'Ash Wednesday',
    kind: 'axe',
    from: 'elite',
    at: 7,
    tier: 5,
    perk: 'phoenix',
    stats: { might: 0.14, hearty: 0.06 },
    text: 'Followed, without fail, by Thursday.',
  },
  whistle: {
    name: 'The Count’s Silver Whistle',
    kind: 'amulet',
    from: 'elite',
    at: 8,
    tier: 5,
    perk: 'scent',
    stats: { luck: 0.12, swift: 0.04 },
    text: 'Only the very important can hear it.',
  },
  mudge: {
    name: 'Ducal Waders',
    kind: 'boots',
    from: 'elite',
    at: 9,
    tier: 6,
    perk: 'sleepless',
    stats: { hearty: 0.1, ward: 0.1 },
    text: 'Property of the Duke of Puddles. Dry inside, somehow.',
  },
  toothsome: {
    name: 'Second Set of Teeth',
    kind: 'dagger',
    from: 'elite',
    at: 10,
    tier: 6,
    perk: 'leech',
    stats: { keen: 0.08, might: 0.1 },
    text: 'For company.',
  },
  nightwarden: {
    name: 'Lantern Helm',
    kind: 'helm',
    from: 'elite',
    at: 11,
    tier: 7,
    perk: 'giant',
    stats: { ward: 0.16, might: 0.08 },
    text: 'Somebody has to stay up.',
  },
  firstsnow: {
    name: 'The First Snow',
    kind: 'cloak',
    from: 'elite',
    at: 12,
    tier: 8,
    perk: 'stride',
    stats: { swift: 0.08, luck: 0.12 },
    text: 'Gone by noon. So is its wearer.',
  },
  hoar: {
    name: 'Captain Hoar’s Salute',
    kind: 'gloves',
    from: 'elite',
    at: 13,
    tier: 8,
    perk: 'toll',
    stats: { might: 0.14, ward: 0.12 },
    text: 'Frozen mid-gesture. Which gesture is a matter of debate.',
  },
  quarterpast: {
    name: 'Quarter Past',
    kind: 'sword',
    from: 'elite',
    at: 14,
    tier: 9,
    perk: 'storm',
    stats: { might: 0.18, swift: 0.08 },
    text: 'You just missed it.',
  },
  // ---- At the end of a treasure map
  saucepan: {
    name: 'Saucepan of the Lost Picnic',
    kind: 'helm',
    from: 'map',
    at: 0,
    tier: 2,
    perk: 'chef',
    stats: { hearty: 0.08, craft: 0.05 },
    text: 'Buried with full honours and half a sandwich.',
  },
  pockets: {
    name: 'All Pockets',
    kind: 'tunic',
    from: 'map',
    at: 0,
    tier: 4,
    perk: 'packrat',
    stats: { luck: 0.1, greed: 0.2 },
    text: 'There is a coat in there somewhere.',
  },
  compass: {
    name: 'Compass That Points at Cheese',
    kind: 'amulet',
    from: 'map',
    at: 0,
    tier: 5,
    perk: 'cartographer',
    stats: { luck: 0.15 },
    text: 'More useful than it sounds.',
  },
  apron: {
    name: 'The Foreman’s Apron',
    kind: 'robe',
    from: 'map',
    at: 0,
    tier: 6,
    perk: 'errand',
    stats: { craft: 0.15, wisdom: 0.05 },
    text: 'Sleeves rolled up since before the bells.',
  },
  basket: {
    name: 'Bottomless Ring',
    kind: 'ring',
    from: 'map',
    at: 0,
    tier: 7,
    perk: 'plenty',
    stats: { luck: 0.1, craft: 0.08 },
    text: 'Things fall out of it that never went in.',
  },
  comet: {
    name: 'Comet on a Stick',
    kind: 'staff',
    from: 'map',
    at: 0,
    tier: 8,
    perk: 'archmage',
    stats: { arcane: 0.35, wisdom: 0.06 },
    text: 'Do not point it at the observatory. They get excited.',
  },
};

/** Chances of common, uncommon, rare and epic. Luck moves weight to the right. */
export const ODDS = {
  foe: [64, 28, 7, 1],
  chest: [0, 50, 38, 12],
  elite: [0, 36, 46, 18],
  map: [0, 30, 48, 22],
} as const;
