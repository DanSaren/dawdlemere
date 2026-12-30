import { QUESTS, type Quest } from '../content/quests.ts';
import {
  BUILDINGS,
  type Building,
  buildingNeeds,
  FESTIVAL_TIME,
  festivalLanterns,
  festivalNeeds,
  GROWTH,
  levelCap,
  WISHES,
} from '../content/village.ts';
import type { Game } from '../game.ts';
import { canPay, earn, type Price, pay, store } from './growth.ts';
import { lootChest } from './loot.ts';

// ---- Building

export interface BuildOrder extends Price {
  /** The level it will have afterwards. */
  readonly level: number;
  /** Name of the extension this level adds, if it is one. */
  readonly part: string | null;
}
/** The next level of a building, or null when it cannot grow until another bell rings. */
export function nextLevel(g: Game, id: string): BuildOrder | null {
  const index = BUILDINGS.findIndex((b) => b.id === id);
  const b = BUILDINGS[index] as Building;
  const level = g.state.buildings[id] ?? 0;
  if (level >= levelCap(g.derived.bells)) return null;
  const less = g.state.wishes.includes('friends') ? 0.9 : 1;
  const wood = g.derived.talents.has('planks') ? 0.8 : 1;
  return {
    level: level + 1,
    part: (level + 1) % 10 === 0 ? (b.parts[(level + 1) / 10 - 1] ?? null) : null,
    gold: Math.round(b.price * GROWTH ** level * less),
    goods: buildingNeeds(index, level).map((x) => ({ id: x.id, count: Math.ceil(x.count * less * (x.id.startsWith('log') ? wood : 1)) })),
  };
}
export const canBuild = (g: Game, id: string): boolean => {
  const order = nextLevel(g, id);
  return order !== null && canPay(g, order);
};
export function build(g: Game, id: string): boolean {
  const order = nextLevel(g, id);
  if (!order || !pay(g, order)) return false;
  g.state.buildings[id] = order.level;
  g.changed();
  g.emit({ type: 'built', id, level: order.level });
  return true;
}
/** A house is talked about once the one before it stands. */
export const isKnown = (g: Game, id: string): boolean => {
  const index = BUILDINGS.findIndex((b) => b.id === id);
  return index === 0 || (g.state.buildings[(BUILDINGS[index - 1] as Building).id] ?? 0) >= 3;
};

// ---- The Lantern Festival

export function festivalPrice(g: Game): Price {
  const { gold, goods } = festivalNeeds(g.state.counts.festivals);
  const less = g.derived.talents.has('bigtable') ? 0.5 : 1;
  return { gold, goods: goods.map((x) => (x.id.startsWith('meal') ? { ...x, count: Math.ceil(x.count * less) } : x)) };
}
export function holdFestival(g: Game): boolean {
  const { state } = g;
  if (!pay(g, festivalPrice(g))) return false;
  const lanterns = festivalLanterns(state.counts.festivals);
  state.lanterns += lanterns;
  state.counts.festivals++;
  state.buffs.festival = FESTIVAL_TIME;
  g.changed();
  g.emit({ type: 'festival', lanterns });
  return true;
}

export function buyWish(g: Game, id: string): boolean {
  const { state } = g;
  const wish = WISHES.find((p) => p.id === id);
  if (!wish || state.wishes.includes(id) || state.lanterns - state.spent < wish.price) return false;
  state.spent += wish.price;
  state.wishes.push(id);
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
  if (gear !== undefined) lootChest(g, gear, 'bounty');
  if (bottle) {
    g.state.bottles++;
    g.state.fairies++;
  }
  g.emit({ type: 'quest', at: g.state.quest });
  g.state.quest++;
  return true;
}
