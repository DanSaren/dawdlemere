import type { Derived } from '../derive.ts';
import type { State } from '../state.ts';
import { BUILDINGS } from './village.ts';
import { FIELDS, REGIONS } from './world.ts';

export interface Reward {
  readonly gold?: number;
  readonly materials?: Readonly<Record<string, number>>;
  /** A piece of gear of this level. */
  readonly gear?: number;
  readonly bottle?: boolean;
}

export interface Quest {
  readonly title: string;
  readonly text: string;
  readonly progress: (s: State, d: Derived) => readonly [have: number, need: number];
  readonly reward: Reward;
  /** The panel where it is done. */
  readonly at: 'world' | 'hero' | 'work' | 'village' | 'book';
}

const clear = (field: number, title: string, text: string, reward: Reward): Quest => ({
  title,
  text,
  progress: (s) => [s.kills[field] as number, FIELDS[field]?.clear as number],
  reward,
  at: 'world',
});
const boss = (region: number, title: string, text: string, reward: Reward): Quest => ({
  title,
  text,
  progress: (s) => [Math.min(1, s.bosses[region] as number), 1],
  reward,
  at: 'world',
});
const level = (skill: keyof Derived['levels'], need: number, title: string, text: string, reward: Reward): Quest => ({
  title,
  text,
  progress: (_, d) => [d.levels[skill], need],
  reward,
  at: 'work',
});
const own = (id: string, need: number, title: string, text: string, reward: Reward): Quest => ({
  title,
  text: text || `Own ${need} of: ${BUILDINGS.find((b) => b.id === id)?.name}`,
  progress: (s) => [s.buildings[id] ?? 0, need],
  reward,
  at: 'village',
});

/** The errand list: one line at a time, always something worth doing next. */
export const QUESTS: readonly Quest[] = [
  {
    title: 'Out the Door',
    text: 'Your hero fights alone. Watch them see off 3 Puddlings on Orchard Walk.',
    progress: (s) => [s.kills[0] as number, 3],
    reward: { gold: 20 },
    at: 'world',
  },
  own('beehive', 1, 'Something That Hums', 'Buy a beehive in the village. It earns gold whether you look or not.', { gold: 25 }),
  clear(0, 'Orchard Walk', 'Clear Orchard Walk to open the road to Crow Terrace.', { gold: 60, materials: { 'meal-1': 8 } }),
  {
    title: 'Mind the Hedges',
    text: 'Click grass and pots in the picture. People hide the oddest things in them.',
    progress: (s) => [s.counts.cut, 5],
    reward: { gold: 50 },
    at: 'world',
  },
  level('wood', 3, 'Firewood', 'Fell apple trees until Woodcutting reaches level 3. Look under Work.', {
    gold: 80,
    materials: { 'log-1': 10 },
  }),
  level('mine', 3, 'Something Shiny', 'Mine copper until Mining reaches level 3.', { gold: 80, materials: { 'ore-1': 12 } }),
  {
    title: 'Hot Work',
    text: 'Smelt copper bars and forge any piece of gear.',
    progress: (s) => [Math.min(1, s.counts.crafted), 1],
    reward: { gold: 120, materials: { 'bar-1': 6 } },
    at: 'work',
  },
  {
    title: 'Sharp Enough',
    text: 'Whet your edge once. Fittings stay when you change weapons.',
    progress: (s) => [s.fittings.edge, 1],
    reward: { gold: 150 },
    at: 'hero',
  },
  own('henhouse', 5, 'Do Not Pick Them Up', 'Own 5 henhouses.', { gold: 300 }),
  {
    title: 'Proper Lunch',
    text: 'Catch some fish and cook 10 meals. The hero eats when hurt.',
    progress: (s) => [s.counts.cooked, 10],
    reward: { materials: { 'meal-1': 15 }, gold: 150 },
    at: 'work',
  },
  {
    title: 'The First Improvement',
    text: 'Own 10 of a building, bring it 10 logs or bars, and it doubles.',
    progress: (s) => [
      Math.min(
        1,
        Object.values(s.works).reduce((a, b) => a + b, 0),
      ),
      1,
    ],
    reward: { gold: 600 },
    at: 'village',
  },
  clear(2, 'The Cellar Key', 'Clear the Weir Path. One of the Gadabouts is wearing a key.', { gold: 800, gear: 3 }),
  boss(
    0,
    'Long Live the King',
    'Go down into the Root Cellar. When the guardian draws breath, raise your shield, or use what you found there.',
    { gold: 2500, gear: 4 },
  ),
  {
    title: 'A Crack in Things',
    text: 'Go back to Orchard Walk with your bombs and click the cracked boulder.',
    progress: (s) => [Math.min(1, s.secrets.length), 1],
    reward: { gold: 1500, bottle: true },
    at: 'world',
  },
  own('windmill', 5, 'Against the Wind', 'Own 5 windmills.', { gold: 2e4 }),
  {
    title: 'Wanted',
    text: 'Finish 2 bounties. The current one is posted under World.',
    progress: (s) => [s.counts.bounties, 2],
    reward: { gold: 8000, gear: 5 },
    at: 'world',
  },
  level('smith', 15, 'Iron Hands', 'Reach Smithing 15 and work with iron.', { materials: { 'bar-2': 15 } }),
  boss(1, 'Try It On', 'Find Nan Longlegs in the Hollow Oak.', { gold: 6e4, gear: 7 }),
  {
    title: 'Magpie',
    text: 'Collect 5 different curios.',
    progress: (s) => [s.curios.filter((c) => c > 0).length, 5],
    reward: { gold: 5e4 },
    at: 'book',
  },
  own('bakery', 25, 'Bread for Everyone', 'Own 25 bakeries.', { gold: 5e6 }),
  {
    title: 'Lights on the Water',
    text: 'Hold a Lantern Festival. The village starts over, brighter.',
    progress: (s) => [s.counts.festivals, 1],
    reward: { gold: 500, bottle: true },
    at: 'village',
  },
  boss(2, 'Put the Kettle On', 'Settle the Boilerback under Kettle Hills.', { gold: 2e6, gear: 10 }),
  { title: 'Heart and a Half', text: 'Find 4 heart pieces.', progress: (s) => [s.pieces, 4], reward: { gold: 3e6 }, at: 'book' },
  boss(3, 'Lights Out', 'Follow the light in the Flooded Vault. Then stop following it.', { gold: 5e7, gear: 13 }),
  {
    title: 'Four Hundred',
    text: 'Reach a total level of 400.',
    progress: (_, d) => [d.totalLevel, 400],
    reward: { gold: 2e8 },
    at: 'work',
  },
  boss(4, 'The Fifth Bell', 'Climb the Silent Belfry and get the voices back.', { gold: 5e9, gear: 16 }),
  {
    title: 'Every Last Corner',
    text: `Open all ${FIELDS.length} secrets.`,
    progress: (s) => [s.secrets.length, FIELDS.length],
    reward: { gold: 1e10 },
    at: 'book',
  },
  {
    title: 'Completely Unhurried',
    text: 'Reach level 99 in any skill.',
    progress: (_, d) => [Math.max(...Object.values(d.levels)), 99],
    reward: { gold: 1e11 },
    at: 'work',
  },
  {
    title: 'Curator',
    text: 'Bring every curio to five stars.',
    progress: (s) => [s.curios.filter((c) => c >= 50).length, FIELDS.length],
    reward: { gold: 1e12 },
    at: 'book',
  },
  {
    title: 'Dawdler of Renown',
    text: `Defeat every guardian 25 times, all ${REGIONS.length} of them.`,
    progress: (s) => [s.bosses.filter((b) => b >= 25).length, REGIONS.length],
    reward: { gold: 1e13 },
    at: 'world',
  },
];
