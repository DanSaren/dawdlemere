export const ABILITY_IDS = ['shield', 'spin', 'bomb', 'bow', 'grapnel', 'lamp', 'handbell'] as const;
export type AbilityId = (typeof ABILITY_IDS)[number];

export interface Ability {
  readonly name: string;
  readonly icon: string;
  readonly cooldown: number;
  /** Damage as a multiple of a normal hit. */
  readonly power: number;
  readonly burn?: number;
  readonly stun?: number;
  readonly text: string;
  /** What it opens in the world. */
  readonly opens?: string;
}

export const ABILITIES: Readonly<Record<AbilityId, Ability>> = {
  shield: {
    name: 'Raise Shield',
    icon: 'skill-guard',
    cooldown: 5,
    power: 0,
    text: 'Stops everything for a second. Block a heavy blow and the attacker staggers.',
  },
  spin: { name: 'Spin Cut', icon: 'skill-spin', cooldown: 9, power: 3, text: 'A full turn with the blade out.' },
  bomb: { name: 'Bombs', icon: 'bomb', cooldown: 16, power: 5.5, text: 'Light, throw, regret nothing.', opens: 'Breaks cracked boulders' },
  bow: { name: 'Yew Bow', icon: 'bow', cooldown: 13, power: 4.5, text: 'Finds eyes.', opens: 'Hits far targets' },
  grapnel: {
    name: 'Grapnel',
    icon: 'grapnel',
    cooldown: 18,
    power: 3.5,
    stun: 1.5,
    text: 'Pulls you there, or it here. Leaves the target dizzy.',
    opens: 'Crosses gaps from post to post',
  },
  lamp: {
    name: 'Hearth Lamp',
    icon: 'lamp',
    cooldown: 22,
    power: 1,
    burn: 9,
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

export const SPIN_LEVEL = 5;
/** Using an ability yourself, instead of leaving it to the hero, hits this much harder. */
export const BY_HAND = 1.5;
/** The right treasure at the right moment. */
export const WEAK_POINT = { power: 3, stun: 3 } as const;
export const BURN_TIME = 8;
