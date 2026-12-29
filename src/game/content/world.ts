import type { TreasureId } from './abilities.ts';
import type { StatId } from './items.ts';

export interface Monster {
  readonly id: string;
  readonly name: string;
  /** Hearts and speed relative to its neighbours. */
  readonly hp: number;
  readonly bite: number;
  readonly pace: number;
  readonly curio: { readonly name: string; readonly text: string; readonly stat: StatId; readonly per: number };
}

/** Now and then one of a kind has made a name for itself. */
export interface Elite {
  readonly name: string;
  readonly title: string;
  readonly trait: 'swift' | 'stout' | 'fierce' | 'mending';
}
export const TRAITS: Readonly<Record<Elite['trait'], string>> = {
  swift: 'Quick: strikes far more often',
  stout: 'Thick-skinned: takes a lot of hitting',
  fierce: 'Fierce: hits much harder',
  mending: 'Mending: gets better if you dawdle',
};

export interface Field {
  readonly name: string;
  readonly monster: Monster;
  readonly elite: Elite;
  /** Kills that open the way onward. */
  readonly clear: number;
}

export interface Boss {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly slam: string;
  readonly bell: string;
}

export interface Region {
  readonly name: string;
  readonly text: string;
  readonly fields: readonly Field[];
  readonly dungeon: { readonly name: string; readonly key: string; readonly treasure: TreasureId; readonly boss: Boss };
}

const monster = (id: string, name: string, [hp, bite, pace]: [number, number, number], curio: Monster['curio']): Monster => ({
  id,
  name,
  hp,
  bite,
  pace,
  curio,
});

export const REGIONS: readonly Region[] = [
  {
    name: 'The Buttermeads',
    text: 'Orchards and slow water. Nobody here has been on time since the bells stopped.',
    fields: [
      {
        name: 'Orchard Walk',
        clear: 15,
        elite: { name: 'Old Wobbles', title: 'Eldest of the pond', trait: 'mending' },
        monster: monster('puddling', 'Puddling', [0.8, 0.28, 2.4], {
          name: 'Swallowed Marble',
          text: 'It has seen things. Mostly grass.',
          stat: 'greed',
          per: 0.03,
        }),
      },
      {
        name: 'Crow Terrace',
        clear: 25,
        elite: { name: 'Bristle the Unhugged', title: 'It is a long story, and a sore subject', trait: 'fierce' },
        monster: monster('thornhog', 'Thornhog', [1.1, 1, 2.6], { name: 'Good Quill', text: 'Writes in brown.', stat: 'keen', per: 0.008 }),
      },
      {
        name: 'Weir Path',
        clear: 35,
        elite: { name: 'Lady Fernanda', title: 'Potted, but never planted', trait: 'swift' },
        monster: monster('gadabout', 'Gadabout', [1, 1, 1.9], {
          name: 'Unattended Plant Pot',
          text: 'The former tenant left on foot.',
          stat: 'swift',
          per: 0.012,
        }),
      },
    ],
    dungeon: {
      name: 'The Root Cellar',
      key: 'Cellar Key',
      treasure: 'bomb',
      boss: { id: 'rutabaga', name: 'King Rutabaga', title: 'Crowned himself', slam: 'takes a deep breath', bell: 'Morning Bell' },
    },
  },
  {
    name: 'Tanglewood',
    text: 'The trees have been standing closer together lately.',
    fields: [
      {
        name: 'Gloaming Edge',
        clear: 45,
        elite: { name: 'Sir Truffle', title: 'Knight of the damp places', trait: 'stout' },
        monster: monster('capling', 'Capling', [1, 0.9, 2.3], {
          name: 'Pinch of Spores',
          text: 'Do not sneeze.',
          stat: 'wisdom',
          per: 0.02,
        }),
      },
      {
        name: 'Lily Ford',
        clear: 55,
        elite: { name: 'The Burning Question', title: 'It keeps coming back to the porch', trait: 'swift' },
        monster: monster('mothlamp', 'Mothlamp', [0.8, 1.1, 1.6], {
          name: 'Dusty Wing',
          text: 'Still faintly warm from somebody’s porch light.',
          stat: 'luck',
          per: 0.025,
        }),
      },
      {
        name: 'The Leaning Stand',
        clear: 70,
        elite: { name: 'Grandfather Knot', title: 'Remembers when all this was acorns', trait: 'stout' },
        monster: monster('barkling', 'Barkling', [1.35, 1, 2.8], {
          name: 'Patient Acorn',
          text: 'It is in no hurry whatsoever.',
          stat: 'ward',
          per: 0.025,
        }),
      },
    ],
    dungeon: {
      name: 'The Hollow Oak',
      key: 'Bark Key',
      treasure: 'bow',
      boss: {
        id: 'longlegs',
        name: 'Nan Longlegs',
        title: 'She only wants you to try it on',
        slam: 'raises her needles',
        bell: 'Noon Bell',
      },
    },
  },
  {
    name: 'Kettle Hills',
    text: 'The ground hums, whistles, and is best not sat upon.',
    fields: [
      {
        name: 'Whistling Shelf',
        clear: 80,
        elite: { name: 'Unmoved Maud', title: 'Has stood here since before here', trait: 'stout' },
        monster: monster('cobble', 'Cobble', [1.5, 1, 3], {
          name: 'Split Geode',
          text: 'Plain outside, showing off inside.',
          stat: 'ward',
          per: 0.025,
        }),
      },
      {
        name: 'Blue Spring',
        clear: 95,
        elite: { name: 'Ash Wednesday', title: 'Comes round once a year, and stays', trait: 'fierce' },
        monster: monster('sootling', 'Sootling', [0.85, 1.25, 1.7], {
          name: 'Sulking Coal',
          text: 'Glows when ignored.',
          stat: 'might',
          per: 0.025,
        }),
      },
      {
        name: 'Bat Gate',
        clear: 110,
        elite: { name: 'Count Whistle', title: 'Announces himself at length', trait: 'swift' },
        monster: monster('kettlebat', 'Kettlebat', [0.95, 1.1, 1.5], {
          name: 'Tiny Teapot',
          text: 'Holds one sip.',
          stat: 'swift',
          per: 0.012,
        }),
      },
    ],
    dungeon: {
      name: 'The Boiling Mine',
      key: 'Warm Key',
      treasure: 'grapnel',
      boss: {
        id: 'boilerback',
        name: 'The Boilerback',
        title: 'Two hundred years old and still not hot enough',
        slam: 'opens the stove door',
        bell: 'Teatime Bell',
      },
    },
  },
  {
    name: 'The Sunken Quarter',
    text: 'A town that was asked to move, and declined.',
    fields: [
      {
        name: 'Causeway',
        clear: 125,
        elite: { name: 'Mudge, Duke of Puddles', title: 'A small title, but his own', trait: 'mending' },
        monster: monster('squelch', 'Squelch', [1, 1, 2], {
          name: 'Stubborn Sucker',
          text: 'Has been removed from the table four times.',
          stat: 'greed',
          per: 0.03,
        }),
      },
      {
        name: 'Fish Street',
        clear: 140,
        elite: { name: 'Toothsome', title: 'Smiles first', trait: 'fierce' },
        monster: monster('snapjaw', 'Snapjaw', [1.1, 1.3, 1.9], {
          name: 'Loose Tooth',
          text: 'There are plenty more where it came from.',
          stat: 'keen',
          per: 0.008,
        }),
      },
      {
        name: 'Four Bridges',
        clear: 155,
        elite: { name: 'The Night Warden', title: 'Never signed off', trait: 'stout' },
        monster: monster('drowner', 'Drowned Warden', [1.4, 1.1, 2.6], {
          name: 'Tarnished Badge',
          text: 'Still on duty.',
          stat: 'might',
          per: 0.025,
        }),
      },
    ],
    dungeon: {
      name: 'The Flooded Vault',
      key: 'Barnacled Key',
      treasure: 'lamp',
      boss: { id: 'lampjaw', name: 'Old Lampjaw', title: 'Keeps the light on for visitors', slam: 'opens wide', bell: 'Evening Bell' },
    },
  },
  {
    name: 'Bellfrost',
    text: 'Snow falls here without a sound. So does everything else.',
    fields: [
      {
        name: 'Hushed Pines',
        clear: 170,
        elite: { name: 'First Snow', title: 'Early, as every year', trait: 'swift' },
        monster: monster('flurry', 'Flurry', [0.9, 1.1, 1.7], {
          name: 'Unmelted Flake',
          text: 'No two alike. This one disagrees.',
          stat: 'luck',
          per: 0.025,
        }),
      },
      {
        name: 'Pillar Rise',
        clear: 190,
        elite: { name: 'Captain Hoar', title: 'Holding the stairs since the frost', trait: 'fierce' },
        monster: monster('rimeguard', 'Rimeguard', [1.45, 1.15, 2.7], {
          name: 'Frozen Key',
          text: 'It opened something, once.',
          stat: 'ward',
          per: 0.025,
        }),
      },
      {
        name: 'The Last Steps',
        clear: 210,
        elite: { name: 'Quarter Past', title: 'Always just too late', trait: 'mending' },
        monster: monster('tollwraith', 'Tollwraith', [1.1, 1.3, 2], {
          name: 'Bottled Midnight',
          text: 'Shake gently.',
          stat: 'wisdom',
          per: 0.02,
        }),
      },
    ],
    dungeon: {
      name: 'The Silent Belfry',
      key: 'Soundless Key',
      treasure: 'handbell',
      boss: { id: 'hush', name: 'The Hush', title: '. . .', slam: 'draws in every sound', bell: 'Midnight Bell' },
    },
  },
];

export const FIELDS: readonly Field[] = REGIONS.flatMap((r) => r.fields);
export const FIELDS_PER_REGION = 3;
export const regionOf = (field: number): number => Math.floor(field / FIELDS_PER_REGION);
/** Curio copies needed for each star. */
export const CURIO_STARS = [1, 3, 8, 20, 50] as const;

/** What a dungeon is made of, room by room. */
export type Step = 'foe' | 'chest' | 'boss';
export const DUNGEON: readonly Step[] = ['foe', 'foe', 'foe', 'foe', 'chest', 'foe', 'foe', 'foe', 'boss'];

// ---- Strength of what you meet. It grows with the hero one would expect there: a tier of
// gear every field and a half, the levels to wear it, and a little for all the rest.

const gear = (field: number): number => 1.5 ** (field * (2 / 3));
const training = (field: number): number => 1 + 0.112 * field;
/** Enchantments, curios, potions and the village add up faster on the blade than on the shield. */
const extras = (field: number, each: number): number => 1 + each * field;

export const foeHp = (field: number): number => 28 * gear(field) * training(field) * extras(field, 0.12);
export const foeThreat = (field: number): number => 7.4 * gear(field) * training(field) * extras(field, 0.07);
/** Bites grow with the hearts a hero has by then, so that a hit is felt everywhere. */
export const foeBite = (field: number): number => 5 * (1 + 0.27 * field);
export const foeXp = (field: number): number => 24 * 1.6 ** (field * (2 / 3));
export const foeGold = (field: number): number => 1.7 * 1.27 ** field;
/** Guardians: the first one is still learning the trade. */
export const BOSS_HP = [15, 20, 24, 26, 28] as const;
export const BOSS = { bite: 1.3, xp: 22, gold: 50, pace: 2.4, slam: 3.2, windup: 1.8, every: 3 } as const;
/** Elites are met by chance, out of doors, once a place is no longer new. */
export const ELITE = { odds: 1 / 160, after: 10, hp: 6, bite: 1.25, xp: 12, gold: 25 } as const;
