export const SLOTS = ['weapon', 'shield', 'hood', 'tunic', 'boots', 'ring', 'amulet'] as const;
export type Slot = (typeof SLOTS)[number];
export const KINDS = ['sword', 'hammer', 'spear', 'shield', 'hood', 'tunic', 'boots', 'ring', 'amulet'] as const;
export type Kind = (typeof KINDS)[number];

export const STAT_IDS = ['might', 'ward', 'keen', 'swift', 'luck', 'greed', 'wisdom', 'hearty'] as const;
export type StatId = (typeof STAT_IDS)[number];
export type Stats = Record<StatId, number>;

export interface KindInfo {
  readonly slot: Slot;
  readonly name: string;
  readonly power?: number;
  readonly guard?: number;
  /** Seconds between blows. */
  readonly swing?: number;
}

export const KIND: Readonly<Record<Kind, KindInfo>> = {
  sword: { slot: 'weapon', name: 'Sword', power: 1, swing: 1.2 },
  hammer: { slot: 'weapon', name: 'Hammer', power: 1.55, swing: 1.8 },
  spear: { slot: 'weapon', name: 'Spear', power: 0.77, swing: 0.95 },
  shield: { slot: 'shield', name: 'Shield', guard: 0.32 },
  hood: { slot: 'hood', name: 'Hood', guard: 0.2 },
  tunic: { slot: 'tunic', name: 'Tunic', guard: 0.34 },
  boots: { slot: 'boots', name: 'Boots', guard: 0.14 },
  ring: { slot: 'ring', name: 'Ring' },
  amulet: { slot: 'amulet', name: 'Amulet' },
};

export const RARITIES = ['Plain', 'Fine', 'Rare', 'Grand', 'Storied'] as const;
export type Rarity = 0 | 1 | 2 | 3 | 4;
export const RARITY_POWER = [1, 1.1, 1.22, 1.38, 1.6] as const;
/** Bars that come back when a piece is melted down. */
export const RARITY_BARS = [1, 2, 4, 9, 20] as const;

export interface StatInfo {
  readonly name: string;
  readonly text: string;
  readonly prefix: string;
  readonly suffix: string;
  /** Size of one roll on a level 1 item. */
  readonly roll: number;
}

export const STATS: Readonly<Record<StatId, StatInfo>> = {
  might: { name: 'Might', text: 'more damage', prefix: 'Stout', suffix: 'of the Ox', roll: 0.05 },
  ward: { name: 'Ward', text: 'more guard', prefix: 'Sturdy', suffix: 'of the Tortoise', roll: 0.06 },
  keen: { name: 'Keenness', text: 'chance to hit twice as hard', prefix: 'Keen', suffix: 'of the Heron', roll: 0.025 },
  swift: { name: 'Swiftness', text: 'faster blows and steps', prefix: 'Nimble', suffix: 'of the Hare', roll: 0.03 },
  luck: { name: 'Luck', text: 'more and better finds', prefix: 'Lucky', suffix: 'of the Wren', roll: 0.06 },
  greed: { name: 'Greed', text: 'more gold from foes', prefix: 'Gilded', suffix: 'of the Magpie', roll: 0.08 },
  wisdom: { name: 'Wisdom', text: 'more experience', prefix: 'Learned', suffix: 'of the Owl', roll: 0.04 },
  hearty: { name: 'Heartiness', text: 'more health', prefix: 'Hearty', suffix: 'of the Bear', roll: 0.05 },
};

export interface Item {
  readonly id: number;
  readonly kind: Kind;
  /** 1 to 15, the field it comes from; storied pieces may go beyond. */
  readonly level: number;
  readonly rarity: Rarity;
  readonly stats: Partial<Stats>;
  readonly unique?: string;
  locked?: boolean;
}

/** One storied piece does one thing nothing else does. */
export type PerkId = 'beam' | 'echo' | 'thorns' | 'stride' | 'feast' | 'glow' | 'hourglass' | 'gamble' | 'toll' | 'leech';
export const PERKS: Readonly<Record<PerkId, string>> = {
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
};

export interface Unique {
  readonly name: string;
  readonly kind: Kind;
  readonly region: number;
  /** Only the boss carries it. */
  readonly boss?: boolean;
  readonly perk: PerkId;
  readonly stats: Partial<Stats>;
  readonly text: string;
}

export const UNIQUES: Readonly<Record<string, Unique>> = {
  peeler: {
    name: 'The Royal Peeler',
    kind: 'sword',
    region: 0,
    boss: true,
    perk: 'beam',
    stats: { might: 0.12, keen: 0.05 },
    text: 'The king was right to be nervous.',
  },
  clogs: {
    name: 'Miller’s Good Clogs',
    kind: 'boots',
    region: 0,
    perk: 'stride',
    stats: { swift: 0.08, luck: 0.08 },
    text: 'Good for another hundred miles.',
  },
  thimble: {
    name: 'Nan’s Thimble',
    kind: 'ring',
    region: 1,
    boss: true,
    perk: 'echo',
    stats: { keen: 0.06, swift: 0.06 },
    text: 'Every stitch, twice.',
  },
  foxfire: {
    name: 'Foxfire Hood',
    kind: 'hood',
    region: 1,
    perk: 'glow',
    stats: { luck: 0.16, wisdom: 0.08 },
    text: 'Small lights find it interesting.',
  },
  stovelid: {
    name: 'The Stove Lid',
    kind: 'shield',
    region: 2,
    boss: true,
    perk: 'thorns',
    stats: { ward: 0.18, hearty: 0.1 },
    text: 'Handle with a cloth.',
  },
  ladle: {
    name: 'Quarry Cook’s Ladle',
    kind: 'hammer',
    region: 2,
    perk: 'feast',
    stats: { might: 0.12, hearty: 0.12 },
    text: 'Nobody ever asked for less.',
  },
  lure: {
    name: 'The Little Light',
    kind: 'amulet',
    region: 3,
    boss: true,
    perk: 'leech',
    stats: { hearty: 0.12, greed: 0.2 },
    text: 'Do not follow it. Wear it.',
  },
  ferrypole: {
    name: 'Ferryman’s Pole',
    kind: 'spear',
    region: 3,
    perk: 'toll',
    stats: { might: 0.14, swift: 0.08 },
    text: 'He will want it back.',
  },
  hourcoat: {
    name: 'Coat of Small Hours',
    kind: 'tunic',
    region: 4,
    boss: true,
    perk: 'hourglass',
    stats: { ward: 0.2, wisdom: 0.12 },
    text: 'Always five minutes early.',
  },
  clapper: {
    name: 'The Sixth Bell’s Clapper',
    kind: 'hammer',
    region: 4,
    perk: 'gamble',
    stats: { might: 0.2, keen: 0.1 },
    text: 'There were only ever five bells.',
  },
};

// ---- Fittings: work done on what you wear, kept when you change it

export const FITTING_IDS = ['edge', 'padding', 'soles', 'axe', 'pick', 'rod'] as const;
export type FittingId = (typeof FITTING_IDS)[number];
export interface Fitting {
  readonly name: string;
  readonly icon: (tier: number) => string;
  readonly text: string;
  readonly per: number;
  readonly price: number;
}
export const FITTINGS: Readonly<Record<FittingId, Fitting>> = {
  edge: { name: 'Whetted Edge', icon: (t) => `sword-${t}`, text: 'damage', per: 0.06, price: 1 },
  padding: { name: 'Riveted Padding', icon: (t) => `tunic-${t}`, text: 'guard', per: 0.06, price: 1 },
  soles: { name: 'Hobnailed Soles', icon: (t) => `boots-${t}`, text: 'walking speed', per: 0.05, price: 0.7 },
  axe: { name: 'Felling Axe', icon: () => 'skill-wood', text: 'felling speed', per: 0.05, price: 0.5 },
  pick: { name: 'Pickaxe', icon: () => 'skill-mine', text: 'mining speed', per: 0.05, price: 0.5 },
  rod: { name: 'Fishing Rod', icon: () => 'skill-fish', text: 'fishing speed', per: 0.05, price: 0.5 },
};
export const FITTING_MAX = 25;
export const FITTING_STEP = 5;
