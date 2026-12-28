import type { AbilityId } from './abilities.ts';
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

export interface Secret {
  readonly tool: AbilityId;
  readonly gives: 'piece' | 'bottle' | 'cache';
  readonly text: string;
}

export interface Field {
  readonly name: string;
  readonly monster: Monster;
  /** Kills that open the way onward. */
  readonly clear: number;
  readonly secret: Secret;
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
  readonly dungeon: { readonly name: string; readonly key: string; readonly treasure: AbilityId; readonly boss: Boss };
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
        clear: 12,
        secret: { tool: 'bomb', gives: 'piece', text: 'The boulder by the pond has a crack in it.' },
        monster: monster('puddling', 'Puddling', [0.9, 0.45, 2.4], {
          name: 'Swallowed Marble',
          text: 'It has seen things. Mostly grass.',
          stat: 'greed',
          per: 0.03,
        }),
      },
      {
        name: 'Crow Terrace',
        clear: 20,
        secret: { tool: 'bow', gives: 'bottle', text: 'Someone hung a target in the corner, too high to reach.' },
        monster: monster('thornhog', 'Thornhog', [1.1, 1, 2.6], { name: 'Good Quill', text: 'Writes in brown.', stat: 'keen', per: 0.008 }),
      },
      {
        name: 'Weir Path',
        clear: 30,
        secret: { tool: 'grapnel', gives: 'piece', text: 'A mooring post with nothing moored to it.' },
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
        clear: 40,
        secret: { tool: 'bow', gives: 'piece', text: 'A painted eye watches from the roots.' },
        monster: monster('capling', 'Capling', [1, 0.9, 2.3], {
          name: 'Pinch of Spores',
          text: 'Do not sneeze.',
          stat: 'wisdom',
          per: 0.02,
        }),
      },
      {
        name: 'Lily Ford',
        clear: 50,
        secret: { tool: 'bomb', gives: 'cache', text: 'A round stone, set there on purpose.' },
        monster: monster('mothlamp', 'Mothlamp', [0.8, 1.1, 1.6], {
          name: 'Dusty Wing',
          text: 'Still faintly warm from somebody’s porch light.',
          stat: 'luck',
          per: 0.025,
        }),
      },
      {
        name: 'The Leaning Stand',
        clear: 60,
        secret: { tool: 'lamp', gives: 'piece', text: 'Brambles, thick as a wrist. They would burn.' },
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
        clear: 75,
        secret: { tool: 'grapnel', gives: 'bottle', text: 'An iron ring on a post, facing the far ledge.' },
        monster: monster('cobble', 'Cobble', [1.5, 1, 3], {
          name: 'Split Geode',
          text: 'Plain outside, showing off inside.',
          stat: 'ward',
          per: 0.025,
        }),
      },
      {
        name: 'Blue Spring',
        clear: 90,
        secret: { tool: 'bow', gives: 'piece', text: 'A target, scorched at the edges. Others have tried.' },
        monster: monster('sootling', 'Sootling', [0.85, 1.25, 1.7], {
          name: 'Sulking Coal',
          text: 'Glows when ignored.',
          stat: 'might',
          per: 0.025,
        }),
      },
      {
        name: 'Bat Gate',
        clear: 100,
        secret: { tool: 'handbell', gives: 'cache', text: 'A stone with a bell carved on it. It is listening.' },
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
        clear: 120,
        secret: { tool: 'lamp', gives: 'piece', text: 'Thorns over an old doorstep.' },
        monster: monster('squelch', 'Squelch', [1, 1, 2], {
          name: 'Stubborn Sucker',
          text: 'Has been removed from the table four times.',
          stat: 'greed',
          per: 0.03,
        }),
      },
      {
        name: 'Fish Street',
        clear: 130,
        secret: { tool: 'grapnel', gives: 'cache', text: 'A ferry post. The ferry is down there somewhere.' },
        monster: monster('snapjaw', 'Snapjaw', [1.1, 1.3, 1.9], {
          name: 'Loose Tooth',
          text: 'There are plenty more where it came from.',
          stat: 'keen',
          per: 0.008,
        }),
      },
      {
        name: 'Four Bridges',
        clear: 140,
        secret: { tool: 'bomb', gives: 'piece', text: 'The last stone of a wall that did not fall.' },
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
        clear: 160,
        secret: { tool: 'lamp', gives: 'bottle', text: 'Frozen briars around something warm.' },
        monster: monster('flurry', 'Flurry', [0.9, 1.1, 1.7], {
          name: 'Unmelted Flake',
          text: 'No two alike. This one disagrees.',
          stat: 'luck',
          per: 0.025,
        }),
      },
      {
        name: 'Pillar Rise',
        clear: 180,
        secret: { tool: 'handbell', gives: 'piece', text: 'A bell stone, rimed over. It leans toward sound.' },
        monster: monster('rimeguard', 'Rimeguard', [1.45, 1.15, 2.7], {
          name: 'Frozen Key',
          text: 'It opened something, once.',
          stat: 'ward',
          per: 0.025,
        }),
      },
      {
        name: 'The Last Steps',
        clear: 200,
        secret: { tool: 'handbell', gives: 'cache', text: 'The highest stone. The wind stops beside it.' },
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

// ---- Strength of what you meet, as a function of how far from home it lives

export const foeHp = (field: number): number => 20 * 1.76 ** field;
export const foeThreat = (field: number): number => 7 * 1.6 ** field;
export const foeXp = (field: number): number => 11 * 1.3 ** field;
export const foeGold = (field: number): number => 3 * 1.5 ** field;
/** Bites grow with the hearts a hero has by then, so that a hit is felt everywhere. */
export const foeBite = (field: number): number => 5 * (1 + 0.28 * field);
export const BOSS = { hp: 20, bite: 1.25, xp: 25, gold: 60, pace: 2.4, slam: 3.4, windup: 1.8, every: 3 } as const;
