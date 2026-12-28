import { between, chance, pick, random, weighted } from '../../core/rng.ts';
import {
  type Item,
  KIND,
  KINDS,
  type Kind,
  RARITY_BARS,
  type Rarity,
  STAT_IDS,
  STATS,
  type Stats,
  UNIQUES,
  type Unique,
} from '../content/items.ts';
import { materialId } from '../content/materials.ts';
import { REGIONS } from '../content/world.ts';
import { itemWorth } from '../derive.ts';
import type { GameEvent } from '../events.ts';
import type { Game } from '../game.ts';
import { BAG_SIZE } from '../state.ts';
import { store } from './growth.ts';

export type Source = Extract<GameEvent, { type: 'item' }>['from'];

/** Chances of plain, fine, rare and grand. Luck moves weight to the right. */
const FROM_FOE = [58, 30, 10, 2] as const;
const FROM_CHEST = [0, 45, 42, 13] as const;

export function makeItem(g: Game, kind: Kind, level: number, rarity: Rarity): Item {
  const { state } = g;
  const jewel = KIND[kind].slot === 'ring' || KIND[kind].slot === 'amulet';
  const left = [...STAT_IDS];
  const stats: Partial<Stats> = {};
  for (let n = rarity + (jewel ? 1 : 0); n > 0; n--) {
    const [id] = left.splice(Math.floor(random(state) * left.length), 1) as [keyof Stats];
    const size = STATS[id].roll * between(state, 0.75, 1.3) * (1 + level / 12) * (1 + rarity * 0.1);
    stats[id] = Math.round(size * 1000) / 1000;
  }
  return { id: state.nextItem++, kind, level, rarity, stats };
}

export function makeUnique(g: Game, id: string): Item {
  const { kind, region, stats } = UNIQUES[id] as Unique;
  return { id: g.state.nextItem++, kind, level: region * 3 + 4, rarity: 4, stats, unique: id };
}

export function rollRarity(g: Game, weights: readonly number[]): Rarity {
  const luck = 1 + g.derived.stats.luck;
  return weighted(
    g.state,
    weights.map((w, i) => w * luck ** i),
  ) as Rarity;
}

export const melt = (g: Game, item: Item): void =>
  store(g, materialId('bar', Math.min(4, Math.floor((item.level - 1) / 3))), RARITY_BARS[item.rarity]);

/** Puts a piece in the bag, or makes room by melting the least useful one. */
export function stow(g: Game, item: Item, from: Source): void {
  const { bag, options, gear } = g.state;
  if (item.unique && !g.state.uniques.includes(item.unique)) g.state.uniques.push(item.unique);
  const worn = gear[KIND[item.kind].slot];
  const better = !worn || itemWorth(item) > itemWorth(worn);
  if (!better && !item.unique && item.rarity < options.salvage) {
    melt(g, item);
    g.emit({ type: 'item', item, from, melted: true });
    return;
  }
  bag.push(item);
  if (bag.length > BAG_SIZE) {
    // The best piece for each slot stays; the rest is judged against what is worn in its place.
    const slot = (i: Item): string => KIND[i.kind].slot;
    const use = (i: Item): number => {
      const rival = gear[KIND[i.kind].slot];
      const best = !bag.some((o) => o !== i && slot(o) === slot(i) && itemWorth(o) >= itemWorth(i));
      return itemWorth(i) / (rival ? itemWorth(rival) || 1 : itemWorth(i) || 1) + (best ? 1000 : 0);
    };
    const spare = bag.filter((i) => !i.locked && !i.unique).sort((a, b) => use(a) - use(b))[0] ?? item;
    bag.splice(bag.indexOf(spare), 1);
    melt(g, spare);
    if (spare === item) return g.emit({ type: 'item', item, from, melted: true });
  }
  g.emit({ type: 'item', item, from, melted: false });
}

export function lootFoe(g: Game, field: number, boss: boolean): void {
  const { state, derived } = g;
  const region = Math.floor(field / 3);
  const luck = 1 + derived.stats.luck;
  const odds = (id: string): number => ((UNIQUES[id] as Unique).boss ? (boss ? 1 / 9 : 0) : boss ? 1 / 14 : 1 / 900) * luck;
  // A storied piece turns up only while you do not have it with you.
  const held = (id: string): boolean => state.bag.some((i) => i.unique === id) || Object.values(state.gear).some((i) => i.unique === id);
  for (const id of Object.keys(UNIQUES))
    if ((UNIQUES[id] as Unique).region === region && !held(id) && chance(state, odds(id))) stow(g, makeUnique(g, id), 'foe');
  if (boss) {
    stow(g, makeItem(g, pick(state, KINDS), field + 1, rollRarity(g, FROM_CHEST)), 'chest');
    stow(g, makeItem(g, pick(state, KINDS), field + 2, rollRarity(g, FROM_CHEST)), 'chest');
  } else if (chance(state, 0.075 * luck)) stow(g, makeItem(g, pick(state, KINDS), field + 1, rollRarity(g, FROM_FOE)), 'foe');
}

export const lootChest = (g: Game, level: number, from: Source): void =>
  stow(g, makeItem(g, pick(g.state, KINDS), level, rollRarity(g, FROM_CHEST)), from);

/** What a smith can hope for: the further beyond the metal's level, the finer. */
export function forgeOdds(ahead: number): readonly number[] {
  const skill = Math.max(0, Math.min(1, ahead / 25));
  return [60 - 45 * skill, 32 + 8 * skill, 7 + 25 * skill, 1 + 12 * skill];
}

export const regionName = (field: number): string => REGIONS[Math.floor(field / 3)]?.name ?? '';
