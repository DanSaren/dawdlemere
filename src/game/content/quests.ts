import type { Derived } from '../derive.ts';
import type { State } from '../state.ts';
import { TRINKET_IDS } from './trinkets.ts';
import { BUILDINGS } from './village.ts';
import { FIELDS, REGIONS } from './world.ts';

export interface Reward {
  readonly gold?: number;
  readonly materials?: Readonly<Record<string, number>>;
  /** A piece of gear of this tier. */
  readonly gear?: number;
  readonly bottle?: boolean;
}

export type QuestPlace = 'map' | 'bag' | 'skills' | 'village' | 'journal';
export interface Quest {
  readonly title: string;
  readonly text: string;
  readonly progress: (s: State, d: Derived) => readonly [have: number, need: number];
  readonly reward: Reward;
  /** The panel where it is done, and what to have open there. */
  readonly at: QuestPlace;
  readonly show?: string;
}
type Plan = Omit<Quest, 'title' | 'text' | 'reward'>;
const quest = (title: string, text: string, plan: Plan, reward: Reward): Quest => ({ title, text, ...plan, reward });

const clear = (field: number): Plan => ({
  progress: (s) => [s.kills[field] as number, FIELDS[field]?.clear as number],
  at: 'map',
  show: `field-${field + 1}`,
});
const boss = (region: number): Plan => ({
  progress: (s) => [Math.min(1, s.bosses[region] as number), 1],
  at: 'map',
  show: `dungeon-${region + 1}`,
});
const level = (skill: keyof Derived['levels'], need: number): Plan => ({
  progress: (_, d) => [d.levels[skill], need],
  at: 'skills',
  show: skill,
});
const own = (id: string, need: number): Plan => ({
  progress: (s) => [s.buildings[id] ?? 0, need],
  at: 'village',
  show: id,
});
const count = (what: keyof State['counts'], need: number, at: QuestPlace, show?: string): Plan => ({
  progress: (s) => [s.counts[what], need],
  at,
  ...(show ? { show } : {}),
});
const least = (s: State): number => Math.min(...BUILDINGS.map((b) => s.buildings[b.id] ?? 0));

/** The errand list: one line at a time, always something worth doing next. */
export const QUESTS: readonly Quest[] = [
  quest(
    'Out the Door',
    'Your hero fights alone. Watch them see off 3 Puddlings on Orchard Walk.',
    { progress: (s) => [s.kills[0] as number, 3], at: 'map', show: 'field-1' },
    { gold: 10 },
  ),
  quest('Mind the Hedges', 'Click grass and pots in the picture. People hide the oddest things in them.', count('cut', 5, 'map'), {
    gold: 15,
    materials: { 'meal-1': 5 },
  }),
  quest('Orchard Walk', 'Clear Orchard Walk to open the road to Crow Terrace.', clear(0), { gold: 20, materials: { 'hide-1': 6 } }),
  quest('Firewood', 'Fell apple trees until Woodcutting reaches level 3. Wood builds houses and feeds the forge.', level('wood', 3), {
    materials: { 'log-1': 10 },
  }),
  quest('Something That Hums', 'Build a beehive in the village. It costs gold and wood, and earns gold from then on.', own('beehive', 1), {
    gold: 20,
  }),
  quest('Something Shiny', 'Mine copper until Mining reaches level 3.', level('mine', 3), { materials: { 'ore-1': 12 } }),
  quest('Hot Work', 'Smelt copper bars and forge any piece of gear.', count('crafted', 1, 'skills', 'smith'), {
    gold: 25,
    materials: { 'bar-1': 6, 'hide-1': 5 },
  }),
  quest(
    'Properly Dressed',
    'Wear something in 5 places. Every piece makes blows softer.',
    { progress: (s) => [Object.keys(s.gear).length, 5], at: 'bag' },
    { gold: 30, gear: 0 },
  ),
  quest('Proper Lunch', 'Catch some fish and cook 10 meals. The hero eats when hurt.', count('cooked', 10, 'skills', 'cook'), {
    materials: { 'meal-1': 12 },
    gold: 25,
  }),
  quest('Do Not Pick Them Up', 'Build a henhouse up to level 2.', own('henhouse', 2), { gold: 60 }),
  quest(
    'Green Fingers',
    'Plant clover behind the houses, wait, and harvest. Crops grow while the hero is elsewhere.',
    count('harvested', 5, 'skills', 'farm'),
    {
      materials: { 'crop-1': 10, 'crop-2': 5 },
      gold: 30,
    },
  ),
  quest(
    'The Second Metal',
    'Reach Smithing 8. Pewter makes better everything, and copper soon has nothing left to teach.',
    level('smith', 8),
    {
      materials: { 'bar-2': 8 },
    },
  ),
  quest(
    'A Better Edge',
    'Make any tool out of pewter. Under Smithing, below the forge.',
    { progress: (s) => [Math.min(1, Math.max(...Object.values(s.tools))), 1], at: 'skills', show: 'smith' },
    { gold: 100 },
  ),
  quest('The Stones Hum', 'Draw meadow runes from the standing stone until Magic reaches level 4.', level('magic', 4), {
    materials: { 'rune-1': 15 },
  }),
  quest('A Little Something Extra', 'Enchant a piece of gear. Pick it in your bag, or off your own back.', count('enchanted', 1, 'bag'), {
    gold: 80,
    materials: { 'rune-2': 10 },
  }),
  quest('The Cellar Key', 'Clear the Weir Path. One of the Gadabouts is wearing a key.', clear(2), { gold: 120, gear: 1 }),
  quest('Bottoms Up', 'Brew a potion out of clover and runes, and drink it.', count('drunk', 1, 'skills', 'brew'), {
    materials: { 'potion-1': 3, 'potion-2': 2 },
  }),
  quest(
    'Long Live the King',
    'Go down into the Root Cellar. When the guardian draws breath, raise your shield, or use what you found there.',
    boss(0),
    { gold: 300, gear: 1 },
  ),
  quest(
    'A Crack in Things',
    'Go back to Orchard Walk with your bombs and click the cracked boulder.',
    { progress: (s) => [Math.min(1, s.spots.length), 1], at: 'map', show: 'field-1' },
    { gold: 150, bottle: true },
  ),
  quest('Wanted', 'Finish 2 bounties. The current one is marked on your map.', count('bounties', 2, 'map'), { gold: 250, gear: 2 }),
  quest('Against the Wind', 'Build the windmill up to level 5. It makes all work go faster.', own('windmill', 5), {
    gold: 400,
    materials: { 'log-3': 20 },
  }),
  quest('Iron Hands', 'Reach Smithing 16 and work with iron.', level('smith', 16), { materials: { 'bar-3': 12 } }),
  quest(
    'A Name for Itself',
    'Beat an elite. They are rare, they are tough, and they carry the good things.',
    count('elites', 1, 'journal', 'Elites'),
    {
      gold: 400,
      gear: 2,
    },
  ),
  quest('Try It On', 'Find Nan Longlegs in the Hollow Oak.', boss(1), { gold: 1200, gear: 3 }),
  quest(
    'Magpie',
    'Find 8 different trinkets. They are worth something, mostly to other magpies.',
    { progress: (s) => [s.found.length, 8], at: 'journal', show: 'Trinkets' },
    { gold: 900 },
  ),
  quest(
    'Lights on the Water',
    'Hold a Lantern Festival. Everybody brings something to eat.',
    count('festivals', 1, 'village', 'festival'),
    {
      gold: 600,
      bottle: true,
    },
  ),
  quest('X', 'Follow a treasure map to its end. Foes drop them now and then, elites more often.', count('maps', 1, 'journal', 'Secrets'), {
    gold: 1500,
    gear: 4,
  }),
  quest(
    'By Ear',
    'Learn a song. They are written on stones in the places where people work.',
    { progress: (s) => [Math.min(1, s.songs.length), 1], at: 'journal', show: 'Songs' },
    { gold: 1200 },
  ),
  quest('Put the Kettle On', 'Settle the Boilerback under Kettle Hills.', boss(2), { gold: 5000, gear: 5 }),
  quest('Heart and a Half', 'Find 4 heart pieces.', { progress: (s) => [s.pieces, 4], at: 'journal', show: 'Secrets' }, { gold: 5000 }),
  quest('Bread for Everyone', 'Build the bakery up to level 20.', own('bakery', 20), { gold: 12000 }),
  quest('Lights Out', 'Follow the light in the Flooded Vault. Then stop following it.', boss(3), { gold: 20000, gear: 7 }),
  quest('Five Hundred', 'Reach a total level of 500.', { progress: (_, d) => [d.totalLevel, 500], at: 'skills' }, { gold: 25000 }),
  quest('The Fifth Bell', 'Climb the Silent Belfry and get the voices back.', boss(4), { gold: 80000, gear: 9 }),
  quest(
    'All Fifteen of Them',
    'Beat every elite at least once.',
    { progress: (s) => [s.elites.filter((n) => n > 0).length, FIELDS.length], at: 'journal', show: 'Elites' },
    { gold: 100000 },
  ),
  quest(
    'A Town of Some Importance',
    'Bring every building to level 30.',
    { progress: (s) => [Math.min(30, least(s)), 30], at: 'village' },
    { gold: 150000 },
  ),
  quest(
    'Cabinet of Small Wonders',
    'Find every trinket there is.',
    { progress: (s) => [s.found.length, TRINKET_IDS.length], at: 'journal', show: 'Trinkets' },
    { gold: 200000 },
  ),
  quest(
    'Completely Unhurried',
    'Reach level 99 in any skill.',
    { progress: (_, d) => [Math.max(...Object.values(d.levels)), 99], at: 'skills' },
    { gold: 500000 },
  ),
  quest(
    'Curator',
    'Bring every curio to five stars.',
    { progress: (s) => [s.curios.filter((c) => c >= 50).length, FIELDS.length], at: 'journal', show: 'Curios' },
    { gold: 1e6 },
  ),
  quest(
    'Dawdler of Renown',
    `Defeat every guardian 25 times, all ${REGIONS.length} of them.`,
    { progress: (s) => [s.bosses.filter((b) => b >= 25).length, REGIONS.length], at: 'map' },
    { gold: 2e6 },
  ),
];
