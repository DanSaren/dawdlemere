import type { State } from '../state.ts';

/**
 * More room for gear, sewn, woven or left by somebody grateful. Every bag
 * comes from another corner of the game, and none of them can be bought.
 */
export interface Bag {
  readonly name: string;
  readonly text: string;
  /** What it is given for. */
  readonly how: string;
  readonly progress: (s: State) => readonly [have: number, need: number];
  /** The page of the panel where that is done. */
  readonly at: readonly [panel: 'skills' | 'journal' | 'village', show: string];
}
export const BAGS = {
  pouch: {
    name: 'Bounty Pouch',
    text: 'For small change, and proof.',
    how: 'Bring in 5 bounties',
    progress: (s) => [s.counts.bounties, 5],
    at: ['skills', 'hunt'],
  },
  purse: {
    name: 'Magpie’s Purse',
    text: 'It closes by itself, on whatever glitters.',
    how: 'Find 12 different trinkets',
    progress: (s) => [s.found.length, 12],
    at: ['journal', 'Trinkets'],
  },
  haversack: {
    name: 'Digger’s Haversack',
    text: 'There is still some of the hole in it.',
    how: 'Dig up 5 buried treasures',
    progress: (s) => [s.counts.maps, 5],
    at: ['journal', 'Secrets'],
  },
  basket: {
    name: 'Festival Basket',
    text: 'It came back empty, and somebody had mended the handle.',
    how: 'Hold 3 Lantern Festivals',
    progress: (s) => [s.counts.festivals, 3],
    at: ['village', 'Festival'],
  },
  rucksack: {
    name: 'Rucksack of Names',
    text: 'Every patch on it used to belong to somebody.',
    how: 'Bring down 8 different elites',
    progress: (s) => [s.elites.filter((n) => n > 0).length, 8],
    at: ['journal', 'Elites'],
  },
} as const satisfies Record<string, Bag>;
export type BagId = keyof typeof BAGS;
export const BAG_IDS = Object.keys(BAGS) as BagId[];

/** Pieces the bag holds from the start, and with each further bag. */
export const BAG_SIZE = 35;
export const BAG_ROOM = 8;
export const bagSpace = (s: Pick<State, 'bags'>): number => BAG_SIZE + s.bags.length * BAG_ROOM;
