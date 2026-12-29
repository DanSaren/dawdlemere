import type { Kind } from './items.ts';

/**
 * What a hero can do besides swinging. The first five belong to whatever is in
 * the hand: a guard, a quick art, a strong one, a breather and a finale, each
 * weapon with its own. The rest are treasures, and work with anything.
 */
export const ARTS = ['shield', 'quick', 'strong', 'breath', 'finale'] as const;
export const TREASURES = ['bomb', 'bow', 'grapnel', 'lamp', 'handbell'] as const;
export const ABILITY_IDS = [...ARTS, ...TREASURES] as const;
export type ArtId = (typeof ARTS)[number];
export type TreasureId = (typeof TREASURES)[number];
export type AbilityId = (typeof ABILITY_IDS)[number];
/** The level at which each art is learned, in Attack or, for a staff, in Magic. */
export const ART_LEVEL: Readonly<Record<ArtId, number>> = { shield: 0, quick: 5, strong: 12, breath: 20, finale: 45 };

export interface Ability {
  readonly name: string;
  readonly icon: string;
  readonly cooldown: number;
  /** Damage as a multiple of a normal hit. */
  readonly power: number;
  readonly burn?: number;
  readonly stun?: number;
  /** Always a lucky hit. */
  readonly sure?: boolean;
  /** Throws the target back, so that it has to come all the way again. */
  readonly push?: boolean;
  /** Share of all health given back. */
  readonly heals?: number;
  /** Cast, not swung: grows with Magic. */
  readonly spell?: boolean;
  readonly text: string;
  /** What it opens in the world. */
  readonly opens?: string;
}
export type Arm = Extract<Kind, 'sword' | 'axe' | 'hammer' | 'spear' | 'dagger' | 'staff'>;

const GUARD: Ability = {
  name: 'Raise Shield',
  icon: 'skill-guard',
  cooldown: 5,
  power: 0,
  text: 'Stops everything for a second. Block a heavy blow and the attacker staggers.',
};
const WIND: Ability = {
  name: 'Second Wind',
  icon: 'art-breath',
  cooldown: 30,
  power: 0,
  heals: 0.22,
  text: 'Shoulders down. Breathe. On we go.',
};

const WEAPONS: Readonly<Record<Arm, Readonly<Record<ArtId, Ability>>>> = {
  sword: {
    shield: GUARD,
    quick: { name: 'Spin Cut', icon: 'skill-spin', cooldown: 10, power: 2.4, text: 'A full turn with the blade out.' },
    strong: {
      name: 'Crosswise',
      icon: 'art-sword-strong',
      cooldown: 12,
      power: 3.2,
      text: 'Once this way, once that way, before anybody has moved.',
    },
    breath: WIND,
    finale: {
      name: 'Swallow Dive',
      icon: 'art-sword-finale',
      cooldown: 38,
      power: 7,
      text: 'Up, over, and down with everything there is.',
    },
  },
  axe: {
    shield: GUARD,
    quick: { name: 'Cleave', icon: 'art-axe-quick', cooldown: 10, power: 2.4, text: 'Low and wide. Mind your ankles.' },
    strong: {
      name: 'Split Kindling',
      icon: 'art-axe-strong',
      cooldown: 12,
      power: 2,
      burn: 1.3,
      text: 'Along the grain. It goes on hurting for a while.',
    },
    breath: WIND,
    finale: { name: 'Timber', icon: 'art-axe-finale', cooldown: 38, power: 7, text: 'One is supposed to shout it before, not after.' },
  },
  hammer: {
    shield: GUARD,
    quick: {
      name: 'Doorknock',
      icon: 'art-hammer-quick',
      cooldown: 10,
      power: 2,
      stun: 0.8,
      text: 'Anybody home? Leaves the target dizzy.',
    },
    strong: { name: 'Groundshake', icon: 'art-hammer-strong', cooldown: 12, power: 2.8, stun: 0.6, text: 'The floor joins in.' },
    breath: WIND,
    finale: { name: 'Falling Anvil', icon: 'art-hammer-finale', cooldown: 38, power: 6.4, stun: 1.6, text: 'Nobody ever looks up.' },
  },
  spear: {
    shield: GUARD,
    quick: {
      name: 'Long Reach',
      icon: 'art-spear-quick',
      cooldown: 10,
      power: 2.2,
      push: true,
      text: 'Straight through, and pushed back a good way.',
    },
    strong: { name: 'Hailstorm', icon: 'art-spear-strong', cooldown: 12, power: 3.2, text: 'Six points in the time of one.' },
    breath: WIND,
    finale: {
      name: 'Lightning Rod',
      icon: 'art-spear-finale',
      cooldown: 38,
      power: 7,
      text: 'Thrown up at a clear sky. The sky has opinions.',
    },
  },
  dagger: {
    shield: GUARD,
    quick: { name: 'Quick Fingers', icon: 'art-dagger-quick', cooldown: 10, power: 2.4, text: 'Four small cuts. It noticed one of them.' },
    strong: {
      name: 'Turned Back',
      icon: 'art-dagger-strong',
      cooldown: 12,
      power: 1.7,
      sure: true,
      text: 'Gone in a puff of smoke, and suddenly behind. Always a lucky hit.',
    },
    breath: WIND,
    finale: {
      name: 'Hundred Cuts',
      icon: 'art-dagger-finale',
      cooldown: 38,
      power: 7,
      text: 'Nobody has ever counted. It might be ninety.',
    },
  },
  staff: {
    shield: {
      ...GUARD,
      name: 'Ward',
      icon: 'art-staff-shield',
      text: 'A bubble that stops everything for a second. Stop a heavy blow and the attacker staggers.',
    },
    quick: {
      name: 'Keep Off',
      icon: 'art-staff-quick',
      cooldown: 10,
      power: 1.8,
      push: true,
      spell: true,
      text: 'A ring of light, and everybody in it goes back to where they came from.',
    },
    strong: { name: 'Ember', icon: 'spell-ember', cooldown: 12, power: 1.6, burn: 1.6, spell: true, text: 'A small fire with a good arm.' },
    breath: { name: 'Mend', icon: 'spell-mend', cooldown: 30, power: 0, heals: 0.22, spell: true, text: 'Closes what was opened.' },
    finale: {
      name: 'Starfall',
      icon: 'spell-star',
      cooldown: 38,
      power: 7,
      spell: true,
      text: 'The observatory would like that one back.',
    },
  },
};

export const TREASURE: Readonly<Record<TreasureId, Ability>> = {
  bomb: { name: 'Bombs', icon: 'bomb', cooldown: 16, power: 3.8, text: 'Light, throw, regret nothing.', opens: 'Breaks cracked boulders' },
  bow: { name: 'Yew Bow', icon: 'bow', cooldown: 13, power: 3.2, text: 'Finds eyes.', opens: 'Hits far targets' },
  grapnel: {
    name: 'Grapnel',
    icon: 'grapnel',
    cooldown: 18,
    power: 2.6,
    stun: 1.5,
    text: 'Pulls you there, or it here. Leaves the target dizzy.',
    opens: 'Crosses gaps from post to post',
  },
  lamp: {
    name: 'Hearth Lamp',
    icon: 'lamp',
    cooldown: 22,
    power: 1,
    burn: 5,
    text: 'Sets things alight for eight seconds.',
    opens: 'Burns away brambles',
  },
  handbell: {
    name: 'Hand Bell',
    icon: 'handbell',
    cooldown: 34,
    power: 2,
    stun: 4,
    text: 'One clear note. Everything stops to listen.',
    opens: 'Wakes bell stones',
  },
};
export const isTreasure = (id: AbilityId): id is TreasureId => id in TREASURE;
/** What an ability is with this in hand. Bare hands do as a sword would. */
export const abilityOf = (id: AbilityId, arm: Kind | undefined): Ability =>
  isTreasure(id) ? TREASURE[id] : (WEAPONS[arm as Arm] ?? WEAPONS.sword)[id];
export const ARMS = Object.keys(WEAPONS) as Arm[];

/** Using an ability yourself, instead of leaving it to the hero, hits this much harder. */
export const BY_HAND = 1.5;
/** The right treasure at the right moment. */
export const WEAK_POINT = { power: 3, stun: 3 } as const;
export const BURN_TIME = 8;
