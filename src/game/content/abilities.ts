export const ABILITY_IDS = ['shield', 'spin', 'ember', 'mend', 'starfall', 'bomb', 'bow', 'grapnel', 'lamp', 'handbell'] as const;
export type AbilityId = (typeof ABILITY_IDS)[number];

export interface Ability {
  readonly name: string;
  readonly icon: string;
  readonly cooldown: number;
  /** Damage as a multiple of a normal hit. */
  readonly power: number;
  readonly burn?: number;
  readonly stun?: number;
  /** Share of all health given back. */
  readonly heals?: number;
  /** Cast, not swung: grows with Magic. */
  readonly spell?: boolean;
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
  spin: { name: 'Spin Cut', icon: 'skill-spin', cooldown: 10, power: 2.4, text: 'A full turn with the blade out.' },
  ember: { name: 'Ember', icon: 'spell-ember', cooldown: 12, power: 1.6, burn: 1.6, spell: true, text: 'A small fire with a good arm.' },
  mend: { name: 'Mend', icon: 'spell-mend', cooldown: 30, power: 0, heals: 0.22, spell: true, text: 'Closes what was opened.' },
  starfall: {
    name: 'Starfall',
    icon: 'spell-star',
    cooldown: 38,
    power: 7,
    spell: true,
    text: 'The observatory would like that one back.',
  },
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

/** Using an ability yourself, instead of leaving it to the hero, hits this much harder. */
export const BY_HAND = 1.5;
/** The right treasure at the right moment. */
export const WEAK_POINT = { power: 3, stun: 3 } as const;
export const BURN_TIME = 8;
