import { FITTING_MAX, FITTING_STEP, FITTINGS, type FittingId } from '../content/items.ts';
import { materialId } from '../content/materials.ts';
import { QUESTS, type Quest } from '../content/quests.ts';
import {
  BUILDINGS,
  type Building,
  FESTIVAL_PERKS,
  GROWTH,
  LANTERN_PRICE,
  MILESTONES,
  WORK_MATERIALS,
  WORK_PRICE,
} from '../content/village.ts';
import type { Game } from '../game.ts';
import { earn, has, store, take } from './growth.ts';
import { lootChest } from './loot.ts';

const building = (id: string): Building => BUILDINGS.find((b) => b.id === id) as Building;

/** Price of the next `count` buildings of a kind. */
export function buildingPrice(g: Game, id: string, count = 1): number {
  const owned = g.state.buildings[id] ?? 0;
  return (building(id).price * GROWTH ** owned * (GROWTH ** count - 1)) / (GROWTH - 1);
}

/** The most of a kind that the purse allows. */
export function affordable(g: Game, id: string): number {
  const next = building(id).price * GROWTH ** (g.state.buildings[id] ?? 0);
  return Math.max(0, Math.floor(Math.log((g.state.gold * (GROWTH - 1)) / next + 1) / Math.log(GROWTH) + 1e-9));
}

export function buyBuilding(g: Game, id: string, count = 1): boolean {
  const price = buildingPrice(g, id, count);
  if (count < 1 || g.state.gold < price) return false;
  g.state.gold -= price;
  g.state.buildings[id] = (g.state.buildings[id] ?? 0) + count;
  g.changed();
  return true;
}

export interface WorkOrder {
  readonly name: string;
  readonly at: number;
  readonly gold: number;
  readonly material: string;
  readonly count: number;
}

/** The next improvement of a building, or null when all are done. */
export function nextWork(g: Game, id: string): WorkOrder | null {
  const done = g.state.works[id] ?? 0;
  if (done >= MILESTONES.length) return null;
  const index = BUILDINGS.findIndex((b) => b.id === id);
  const b = BUILDINGS[index] as Building;
  return {
    name: b.works[done] as string,
    at: MILESTONES[done] as number,
    gold: b.price * (WORK_PRICE[done] as number),
    material: materialId(index % 2 ? 'bar' : 'log', Math.floor(index / 2)),
    count: WORK_MATERIALS[done] as number,
  };
}

export function buyWork(g: Game, id: string): boolean {
  const order = nextWork(g, id);
  if (!order || (g.state.buildings[id] ?? 0) < order.at || g.state.gold < order.gold || !take(g, order.material, order.count)) return false;
  g.state.gold -= order.gold;
  g.state.works[id] = (g.state.works[id] ?? 0) + 1;
  g.changed();
  return true;
}

export interface FittingOrder {
  readonly gold: number;
  readonly material: string;
  readonly count: number;
}

export function nextFitting(g: Game, id: FittingId): FittingOrder | null {
  const level = g.state.fittings[id];
  if (level >= FITTING_MAX) return null;
  return {
    gold: Math.round(60 * 2.7 ** level * FITTINGS[id].price),
    material: materialId('bar', Math.floor(level / FITTING_STEP)),
    count: 2 + (level % FITTING_STEP) * 2,
  };
}

export function buyFitting(g: Game, id: FittingId): boolean {
  const order = nextFitting(g, id);
  if (!order || g.state.gold < order.gold || !take(g, order.material, order.count)) return false;
  g.state.gold -= order.gold;
  g.state.fittings[id]++;
  g.changed();
  return true;
}

// ---- The Lantern Festival: the village starts over, the lanterns stay

export const lanternsWaiting = (g: Game): number => Math.floor(Math.cbrt(g.state.earned / LANTERN_PRICE) + 1e-9);
export const earnedFor = (lanterns: number): number => lanterns ** 3 * LANTERN_PRICE;

export function holdFestival(g: Game): boolean {
  const { state } = g;
  const lanterns = lanternsWaiting(g);
  if (lanterns < 1) return false;
  state.lanterns += lanterns;
  state.counts.festivals++;
  state.gold = 0;
  state.earned = 0;
  state.works = {};
  state.buildings = state.perks.includes('friends') ? { beehive: 10, henhouse: 5 } : {};
  g.changed();
  g.emit({ type: 'festival', lanterns });
  return true;
}

export function buyPerk(g: Game, id: string): boolean {
  const { state } = g;
  const perk = FESTIVAL_PERKS.find((p) => p.id === id);
  if (!perk || state.perks.includes(id) || state.lanterns - state.spent < perk.price) return false;
  state.spent += perk.price;
  state.perks.push(id);
  g.changed();
  return true;
}

// ---- Errands

export const currentQuest = (g: Game): Quest | undefined => QUESTS[g.state.quest];

export function questReady(g: Game): boolean {
  const quest = currentQuest(g);
  if (!quest) return false;
  const [have, need] = quest.progress(g.state, g.derived);
  return have >= need;
}

export function claimQuest(g: Game): boolean {
  const quest = currentQuest(g);
  if (!quest || !questReady(g)) return false;
  const { gold, materials, gear, bottle } = quest.reward;
  if (gold) earn(g, gold);
  for (const [id, count] of Object.entries(materials ?? {})) store(g, id, count);
  if (gear) lootChest(g, gear, 'bounty');
  if (bottle) {
    g.state.bottles++;
    g.state.fairies++;
  }
  g.emit({ type: 'quest', at: g.state.quest });
  g.state.quest++;
  return true;
}

export { has };
