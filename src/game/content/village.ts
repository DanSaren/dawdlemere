export interface Building {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  /** Gold per second from one of them. */
  readonly makes: number;
  readonly text: string;
  /** One improvement for each milestone. */
  readonly works: readonly [string, string, string, string];
}

export const GROWTH = 1.15;
export const MILESTONES = [10, 25, 50, 100] as const;
/** Price of an improvement, as a multiple of the building's first price. */
export const WORK_PRICE = [30, 260, 9000, 1e7] as const;
export const WORK_MATERIALS = [10, 25, 60, 150] as const;

export const BUILDINGS: readonly Building[] = [
  {
    id: 'beehive',
    name: 'Beehive',
    price: 15,
    makes: 0.2,
    text: 'The bees never noticed the bells had stopped.',
    works: ['Second Queen', 'Clover Contract', 'Night Shift Bees', 'Royal Jelly by Post'],
  },
  {
    id: 'henhouse',
    name: 'Henhouse',
    price: 110,
    makes: 1.2,
    text: 'Do not pick up the hens. Really.',
    works: ['Softer Straw', 'A Rooster With Opinions', 'Golden Yolks', 'The Hens Unionise'],
  },
  {
    id: 'plot',
    name: 'Vegetable Plot',
    price: 950,
    makes: 7,
    text: 'All turnips accounted for. Most mornings.',
    works: ['Fences That Work', 'Compost Heap', 'Talking to the Leeks', 'Prize Pumpkin Season'],
  },
  {
    id: 'windmill',
    name: 'Windmill',
    price: 9.5e3,
    makes: 40,
    text: 'Runs on wind and complaints about the wind.',
    works: ['Mended Sails', 'Heavier Stones', 'Wind From Both Sides', 'The Miller Sleeps In It'],
  },
  {
    id: 'bakery',
    name: 'Bakery',
    price: 1.0e5,
    makes: 210,
    text: 'Tomorrow’s bread, today. Yesterday’s bread, half price.',
    works: ['Sourdough Named Agnes', 'Double Oven', 'Butter, Properly', 'Queue Around the Mere'],
  },
  {
    id: 'fishmonger',
    name: 'Fishmonger',
    price: 1.2e6,
    makes: 1250,
    text: 'So fresh it argued about the price.',
    works: ['Ice From Bellfrost', 'Louder Shouting', 'Whole Fish, Half Price', 'A Cat on the Payroll'],
  },
  {
    id: 'alehouse',
    name: 'The Idle Oar',
    price: 1.5e7,
    makes: 7800,
    text: 'Closing time was a bell. So it does not close.',
    works: ['Darts Night', 'Cellar Extension', 'The Good Barrel', 'Songs With All the Verses'],
  },
  {
    id: 'clockmaker',
    name: 'Clockmaker',
    price: 2e8,
    makes: 50000,
    text: 'Eleven clocks, eleven opinions.',
    works: ['Agreeing on Noon', 'Smaller Screws', 'A Cuckoo With Range', 'The Thirteenth Hour'],
  },
  {
    id: 'observatory',
    name: 'Observatory',
    price: 2.8e9,
    makes: 340000,
    text: 'Counts the stars nightly. Always one short.',
    works: ['Longer Telescope', 'Shorter Astronomer', 'Star Insurance', 'Finding the Missing One'],
  },
  {
    id: 'foundry',
    name: 'Bell Foundry',
    price: 4.2e10,
    makes: 2.4e6,
    text: 'Somebody ought to have a spare.',
    works: ['Hotter Fire', 'Perfect Pitch', 'Casting by Moonlight', 'The Sixth Bell'],
  },
];

export interface FestivalPerk {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  readonly text: string;
}
export const FESTIVAL_PERKS: readonly FestivalPerk[] = [
  { id: 'friends', name: 'Old Friends', price: 1, text: 'Every new village starts with 10 beehives and 5 henhouses' },
  { id: 'wicks', name: 'Long Wicks', price: 3, text: 'The hero keeps going for 24 hours while the game is closed, not 12' },
  { id: 'glimmer', name: 'Jars With Holes', price: 6, text: 'Wisps come 40% more often' },
  { id: 'fare', name: 'Festival Fare', price: 10, text: 'Meals heal 30% more' },
  { id: 'shoes', name: 'Dancing Shoes', price: 16, text: '10% swifter in everything' },
  { id: 'wishes', name: 'Paper Wishes', price: 25, text: '20% more luck' },
  { id: 'fireworks', name: 'Fireworks', price: 40, text: 'Abilities hit 35% harder' },
  { id: 'table', name: 'The Long Table', price: 60, text: '25% more experience' },
  { id: 'fiddlers', name: 'Nine Fiddlers', price: 90, text: 'The village earns half as much again' },
  { id: 'masks', name: 'Masked Dance', price: 140, text: '30% more damage to guardians' },
];
/** Each lantern ever lit brightens the village by this much. */
export const LANTERN_BONUS = 0.02;
/** Gold behind the first lantern. Eight times as much makes two, a thousand times ten. */
export const LANTERN_PRICE = 1e7;
