import { materialId } from './materials.ts';

export interface Building {
  readonly id: string;
  readonly name: string;
  /** Gold for the first level. */
  readonly price: number;
  /** Gold a minute for each level. */
  readonly makes: number;
  /** What it does for the hero, and how much of it each level brings. */
  readonly gift: { readonly text: string; readonly per: number };
  readonly text: string;
  /** Names of the extensions, one for every tenth level. */
  readonly parts: readonly [string, string, string, string, string];
}

/** Each level costs this much more gold than the last. */
export const GROWTH = 1.19;
/** Levels that build on one tier of wood or metal before the next is needed. */
export const BAND = 5;
/** Levels a village may reach: more with each bell that rings again. */
export const levelCap = (bells: number): number => 10 + bells * 8;

export const BUILDINGS: readonly Building[] = [
  {
    id: 'beehive',
    name: 'Beehive',
    price: 25,
    makes: 1.2,
    gift: { text: 'healing from meals', per: 0.02 },
    text: 'The bees never noticed the bells had stopped.',
    parts: ['Second Queen', 'Clover Contract', 'Night Shift Bees', 'Royal Jelly by Post', 'A Hum You Can Lean On'],
  },
  {
    id: 'henhouse',
    name: 'Henhouse',
    price: 90,
    makes: 2.4,
    gift: { text: 'health', per: 0.006 },
    text: 'Do not pick up the hens. Really.',
    parts: ['Softer Straw', 'A Rooster With Opinions', 'Golden Yolks', 'The Hens Unionise', 'Egg Futures'],
  },
  {
    id: 'plot',
    name: 'Vegetable Plot',
    price: 240,
    makes: 4,
    gift: { text: 'faster growth of crops', per: 0.02 },
    text: 'All turnips accounted for. Most mornings.',
    parts: ['Fences That Work', 'Compost Heap', 'Talking to the Leeks', 'Prize Pumpkin Season', 'A Scarecrow With Tenure'],
  },
  {
    id: 'windmill',
    name: 'Windmill',
    price: 900,
    makes: 7,
    gift: { text: 'working speed', per: 0.005 },
    text: 'Runs on wind and complaints about the wind.',
    parts: ['Mended Sails', 'Heavier Stones', 'Wind From Both Sides', 'The Miller Sleeps In It', 'Wind on Credit'],
  },
  {
    id: 'bakery',
    name: 'Bakery',
    price: 3.2e3,
    makes: 12,
    gift: { text: 'chance of a second meal from every pot', per: 0.008 },
    text: 'Tomorrow’s bread, today. Yesterday’s bread, half price.',
    parts: ['Sourdough Named Agnes', 'Double Oven', 'Butter, Properly', 'Queue Around the Mere', 'The Secret Is More Butter'],
  },
  {
    id: 'fishmonger',
    name: 'Fishmonger',
    price: 1e4,
    makes: 20,
    gift: { text: 'chance of finding two of anything you gather', per: 0.005 },
    text: 'So fresh it argued about the price.',
    parts: ['Ice From Bellfrost', 'Louder Shouting', 'Whole Fish, Half Price', 'A Cat on the Payroll', 'The Cat Runs It Now'],
  },
  {
    id: 'alehouse',
    name: 'The Idle Oar',
    price: 2.8e4,
    makes: 32,
    gift: { text: 'more elites, from all the talk', per: 0.015 },
    text: 'Closing time was a bell. So it does not close.',
    parts: ['Darts Night', 'Cellar Extension', 'The Good Barrel', 'Songs With All the Verses', 'A Better Barrel'],
  },
  {
    id: 'clockmaker',
    name: 'Clockmaker',
    price: 7.5e4,
    makes: 50,
    gift: { text: 'experience', per: 0.005 },
    text: 'Eleven clocks, eleven opinions.',
    parts: ['Agreeing on Noon', 'Smaller Screws', 'A Cuckoo With Range', 'The Thirteenth Hour', 'Time and a Half'],
  },
  {
    id: 'observatory',
    name: 'Observatory',
    price: 1.9e5,
    makes: 78,
    gift: { text: 'luck', per: 0.012 },
    text: 'Counts the stars nightly. Always one short.',
    parts: ['Longer Telescope', 'Shorter Astronomer', 'Star Insurance', 'Finding the Missing One', 'Naming It Agnes'],
  },
  {
    id: 'foundry',
    name: 'Bell Foundry',
    price: 4.5e5,
    makes: 120,
    gift: { text: 'damage', per: 0.008 },
    text: 'Somebody ought to have a spare.',
    parts: ['Hotter Fire', 'Perfect Pitch', 'Casting by Moonlight', 'The Sixth Bell', 'Nobody Mentions a Seventh'],
  },
];
export const BUILDING_IDS = BUILDINGS.map((b) => b.id);

/** What the next level of a building is made of: logs for one, bars for its neighbour, both for an extension. */
export function buildingNeeds(index: number, level: number): { id: string; count: number }[] {
  const tier = Math.min(9, index + Math.floor(level / BAND));
  const extension = (level + 1) % 10 === 0;
  const logs = { id: materialId('log', tier), count: 6 + level * 2 };
  const bars = { id: materialId('bar', tier), count: 2 + Math.floor(level * 0.7) };
  return extension ? [logs, bars] : index % 2 ? [bars] : [logs];
}

// ---- Feeding: every building has a crop it runs better on

/** One crop keeps its building supplied for this many seconds. */
export const SUPPLY_TIME = 120;
/** What supply does for the gold and for the gift. */
export const SUPPLIED = { gold: 2, gift: 1.5 } as const;

// ---- The field behind the houses

export const PATCHES = 8;
export const patchesOpen = (plot: number): number => Math.min(PATCHES, 2 + Math.floor(plot / 5));
export const growTime = (tier: number): number => 150 * 1.24 ** tier;
export const seedPrice = (tier: number): number => Math.round(4 * 1.6 ** tier);
export const HARVEST = 3;
/** Picked by hand while someone is looking, a crop gives this much more, and now and then a giant. */
export const HAND_PICKED = 2;
export const GIANT = { odds: 1 / 24, crops: 12 } as const;

// ---- The Lantern Festival: everybody brings something

export const festivalNeeds = (held: number): { gold: number; goods: { id: string; count: number }[] } => {
  const tier = Math.min(9, Math.floor(held * 0.8));
  return {
    gold: Math.round(700 * 1.85 ** held),
    goods: [
      { id: materialId('meal', tier), count: 12 + held * 3 },
      { id: materialId('crop', tier), count: 10 + held * 2 },
      { id: materialId('log', tier), count: 30 + held * 5 },
    ],
  };
};
export const festivalLanterns = (held: number): number => 3 + held;
export const FESTIVAL_TIME = 1800;

export interface Wish {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  readonly text: string;
}
export const WISHES: readonly Wish[] = [
  { id: 'friends', name: 'Old Friends', price: 2, text: 'Building takes a tenth less gold and goods' },
  { id: 'wicks', name: 'Long Wicks', price: 3, text: 'Potions and gifts from wisps last half as long again' },
  { id: 'glimmer', name: 'Jars With Holes', price: 5, text: 'Wisps come 40% more often' },
  { id: 'fare', name: 'Festival Fare', price: 7, text: 'Meals heal 30% more' },
  { id: 'shoes', name: 'Dancing Shoes', price: 10, text: '6% swifter in everything' },
  { id: 'wishes', name: 'Paper Wishes', price: 14, text: '20% more luck' },
  { id: 'fireworks', name: 'Fireworks', price: 18, text: 'Abilities hit 35% harder' },
  { id: 'table', name: 'The Long Table', price: 24, text: '12% more experience' },
  { id: 'fiddlers', name: 'Nine Fiddlers', price: 30, text: 'The village earns half as much again' },
  { id: 'masks', name: 'Masked Dance', price: 38, text: '30% more damage to guardians and elites' },
];
/** Each lantern ever lit brightens the village by this much. */
export const LANTERN_BONUS = 0.02;
