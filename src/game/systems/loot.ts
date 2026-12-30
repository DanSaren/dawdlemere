import { between, chance, pick, random, weighted, whole } from '../../core/rng.ts';
import { bagSpace } from '../content/bags.ts';
import { ENCHANT_IDS, ENCHANTS, type EnchantId } from '../content/enchants.ts';
import {
  type Item,
  KIND,
  KINDS,
  type Kind,
  ODDS,
  type Rarity,
  type Recipe,
  STAT_IDS,
  STATS,
  type Stats,
  UNIQUES,
  type Unique,
} from '../content/items.ts';
import { type MaterialKind, materialId } from '../content/materials.ts';
import type { TalentId } from '../content/talents.ts';
import { levelOf, tierOfField } from '../content/tiers.ts';
import { TRINKETS, type Trinket } from '../content/trinkets.ts';
import { foeGold } from '../content/world.ts';
import { canWear, isMage, itemWorth } from '../derive.ts';
import type { GameEvent } from '../events.ts';
import type { Game } from '../game.ts';
import { earn, store } from './growth.ts';

export type Source = Extract<GameEvent, { type: 'item' }>['from'];

export function makeItem(g: Game, kind: Kind, tier: number, rarity: Rarity, enchantOdds = 0): Item {
  const { state } = g;
  const { slot } = KIND[kind];
  const jewel = slot === 'ring' || slot === 'amulet';
  const left = [...STAT_IDS];
  const stats: Partial<Stats> = {};
  for (let n = rarity + (jewel ? 1 : 0); n > 0; n--) {
    const [id] = left.splice(Math.floor(random(state) * left.length), 1) as [keyof Stats];
    const size = STATS[id].roll * between(state, 0.75, 1.3) * (1 + tier / 10) * (1 + rarity * 0.1);
    stats[id] = Math.round(size * 1000) / 1000;
  }
  const item: Item = { id: state.nextItem++, kind, tier, rarity, stats };
  if (enchantOdds && chance(state, enchantOdds)) {
    // Only what a mage of the place could have woven, or a little beyond.
    const fits = ENCHANT_IDS.filter((id) => ENCHANTS[id].slots.includes(slot) && ENCHANTS[id].level <= levelOf(tier) + 15);
    if (fits.length) item.enchant = { id: pick<EnchantId>(state, fits), rank: Math.min(6, 1 + Math.floor(tier / 2) + whole(state, 0, 1)) };
  }
  return item;
}

export function makeUnique(g: Game, id: string): Item {
  const { kind, tier, stats } = UNIQUES[id] as Unique;
  return { id: g.state.nextItem++, kind, tier, rarity: 4, stats, unique: id };
}

export function rollRarity(g: Game, weights: readonly number[]): Rarity {
  const luck = 1 + g.derived.stats.luck * 0.6;
  return weighted(
    g.state,
    weights.map((w, i) => w * luck ** i),
  ) as Rarity;
}

/** What comes back when a piece is taken apart: about a third of what went in, and runes from finer work. */
export function salvageOf(g: Game, item: Item): { id: string; count: number }[] {
  const more = g.derived.talents.has('scraps') ? 1.5 : 1;
  const { recipe } = KIND[item.kind];
  const parts = (Object.entries(recipe as Recipe) as [MaterialKind, number][]).filter(([kind]) => kind !== 'rune');
  const out = parts
    .map(([kind, n]) => ({ id: materialId(kind, item.tier), count: Math.round(n * 0.35 * (1 + item.rarity * 0.3) * more) }))
    .filter((x) => x.count > 0);
  const runes = Math.round((item.rarity * 2 + (item.enchant?.rank ?? 0) * 2) * more);
  if (runes) out.push({ id: materialId('rune', item.tier), count: runes });
  return out;
}
export function salvage(g: Game, item: Item): void {
  for (const { id, count } of salvageOf(g, item)) store(g, id, count);
}

const worn = (g: Game, item: Item): Item | undefined => g.state.gear[KIND[item.kind].slot];
/** Whether the hero would be better off with it, now or once they have the level for it. */
export const isUpgrade = (g: Game, item: Item): boolean => {
  const rival = worn(g, item);
  const mage = isMage(g.state);
  if (otherWay(g, item)) return false;
  // An empty hand casts better than one with a shield in it.
  if (!rival) return !(mage && KIND[item.kind].metal);
  return itemWorth(item, mage) > itemWorth(rival, mage) * 1.005;
};
/** A staff for somebody with a blade, or a blade for somebody with a staff: neither better nor worse, but another way to fight. */
export const otherWay = (g: Game, item: Item): boolean => {
  const { weapon } = g.state.gear;
  return KIND[item.kind].slot === 'weapon' && weapon !== undefined && (item.kind === 'staff') !== (weapon.kind === 'staff');
};
/** Nothing that will be missed. The best of the other way of fighting is worth keeping. */
export const isSpare = (g: Game, item: Item): boolean =>
  !isUpgrade(g, item) && !(otherWay(g, item) && item.tier >= (g.state.gear.weapon?.tier ?? 0));

/** Puts a piece in the bag, or makes room by taking the least useful one apart. */
export function stow(g: Game, item: Item, from: Source): void {
  const { bag, options } = g.state;
  if (item.unique && !g.state.uniques.includes(item.unique)) g.state.uniques.push(item.unique);
  if (!item.unique && item.rarity < options.salvage && isSpare(g, item)) {
    salvage(g, item);
    g.emit({ type: 'item', item, from, melted: true });
    return;
  }
  bag.push(item);
  if (bag.length > bagSpace(g.state)) {
    // The best piece for each slot stays; the rest is judged against what is worn in its place.
    const slot = (i: Item): string => KIND[i.kind].slot;
    const worth = (i: Item): number => itemWorth(i, isMage(g.state));
    const use = (i: Item): number => {
      const rival = worn(g, i);
      const best = !bag.some((o) => o !== i && slot(o) === slot(i) && worth(o) >= worth(i));
      return worth(i) / (rival ? worth(rival) || 1 : worth(i) || 1) + (best ? 1000 : 0);
    };
    const spare = bag.filter((i) => !i.locked && !i.unique).sort((a, b) => use(a) - use(b))[0] ?? item;
    bag.splice(bag.indexOf(spare), 1);
    salvage(g, spare);
    if (spare === item) return g.emit({ type: 'item', item, from, melted: true });
  }
  g.emit({ type: 'item', item, from, melted: false });
}

/** Legendary pieces are met again only while you do not have them with you. */
const held = (g: Game, id: string): boolean =>
  g.state.bag.some((i) => i.unique === id) || Object.values(g.state.gear).some((i) => i.unique === id);
function tryUnique(g: Game, from: Unique['from'], at: number, odds: number, source: Source): void {
  for (const [id, u] of Object.entries(UNIQUES))
    if (
      u.from === from &&
      u.at === at &&
      !held(g, id) &&
      chance(g.state, odds * (1 + g.derived.stats.luck) * (g.derived.talents.has('legends') ? 2 : 1))
    )
      stow(g, makeUnique(g, id), source);
}

/** What the creatures of a field carry: mostly gear a tier behind the place, so that a smith still beats luck. */
const foeTier = (g: Game, field: number): number => Math.max(0, tierOfField(field) - (chance(g.state, 0.3) ? 0 : 1));

export function lootFoe(g: Game, field: number, kind: 'foe' | 'elite' | 'boss'): void {
  const { state, derived } = g;
  const region = Math.floor(field / 3);
  const tier = tierOfField(field);
  const luck = 1 + derived.stats.luck;
  if (kind === 'boss') {
    tryUnique(g, 'boss', region, 1 / 7, 'foe');
    for (let i = 0; i < 2; i++) stow(g, makeItem(g, pick(state, KINDS), tier, rollRarity(g, ODDS.chest), 0.4), 'chest');
    store(g, materialId('hide', tier), 12);
    store(g, materialId('rune', tier), 8);
    return;
  }
  if (kind === 'elite') {
    tryUnique(g, 'elite', field, 1 / 7, 'foe');
    const pieces = derived.talents.has('trophy') ? 2 : 1;
    for (let i = 0; i < pieces; i++) stow(g, makeItem(g, pick(state, KINDS), tier, rollRarity(g, ODDS.elite), 0.5), 'foe');
    store(g, materialId('hide', tier), 8);
    dropMap(g, derived.talents.has('tracker') ? 0.36 : 0.18);
    return;
  }
  tryUnique(g, 'region', region, 1 / 1800, 'foe');
  // Magic draws magic: some of what was cast comes back.
  if (derived.spell !== null && chance(state, 0.2)) store(g, materialId('rune', tier), 1);
  if (chance(state, 0.4))
    store(g, materialId('hide', tier), (chance(state, derived.double) ? 2 : 1) + (derived.talents.has('skinner') ? 1 : 0));
  if (chance(state, 0.03 * luck)) stow(g, makeItem(g, pick(state, KINDS), foeTier(g, field), rollRarity(g, ODDS.foe), 0.08), 'foe');
  if (chance(state, 0.025 * luck * (derived.perks.has('packrat') ? 3 : 1))) findTrinket(g, region);
  dropMap(g, 0.0035 * luck);
}

export function lootChest(g: Game, tier: number, from: Source): void {
  stow(g, makeItem(g, pick(g.state, KINDS), Math.min(9, tier), rollRarity(g, from === 'map' ? ODDS.map : ODDS.chest), 0.3), from);
}
/** At the end of a map: gear, small things, and sometimes what the map was drawn for. */
export function lootMap(g: Game, field: number): void {
  tryUnique(g, 'map', 0, 1 / 14, 'map');
  for (let i = 0; i < 2; i++) lootChest(g, tierOfField(field), 'map');
  for (let i = 0; i < 2; i++) findTrinket(g, Math.floor(field / 3));
  store(g, materialId('rune', tierOfField(field)), 15);
  earn(g, foeGold(field) * 40);
}

// ---- Trinkets and maps

export function findTrinket(g: Game, region: number): void {
  const { state } = g;
  const id = pick(
    state,
    Object.keys(TRINKETS).filter((t) => (TRINKETS[t] as Trinket).from <= region),
  );
  const first = !state.found.includes(id);
  if (first) state.found.push(id);
  state.trinkets[id] = (state.trinkets[id] ?? 0) + 1;
  g.emit({ type: 'trinket', id, first });
}
export const trinketWorth = (id: string): number => {
  const t = TRINKETS[id] as Trinket;
  return Math.round(foeGold(t.from * 3 + 1) * t.worth * 3);
};
export function sellTrinkets(g: Game): number {
  let gold = 0;
  for (const [id, n] of Object.entries(g.state.trinkets)) gold += trinketWorth(id) * n;
  g.state.trinkets = {};
  earn(g, gold);
  return gold;
}

export function dropMap(g: Game, odds: number): void {
  const { state } = g;
  if (state.map || !chance(state, odds * (g.derived.perks.has('cartographer') ? 2 : 1))) return;
  const open = state.kills.map((_, i) => i).filter((i) => g.fieldOpen(i));
  state.map = { field: pick(state, open), x: whole(state, 30, 210), y: whole(state, 44, 136) };
  g.emit({ type: 'map', field: state.map.field });
}

/** What a smith can hope for: the further beyond the metal's level, the finer. */
export function forgeOdds(ahead: number, talents: ReadonlySet<TalentId>): readonly number[] {
  const skill = Math.max(0, Math.min(1, ahead / 20));
  const [common, fine, rare] = [talents.has('mark') ? 0 : 58 - 40 * skill, 32 + 8 * skill, 9 + 23 * skill];
  return [common, fine, rare, talents.has('opus') ? common + fine + rare : (1 + 9 * skill) * (talents.has('masterwork') ? 2 : 1)];
}

/** The best there is in the bag for every slot, among what the hero may wear. */
export function bestInBag(g: Game): Item[] {
  const { levels } = g.derived;
  const best = new Map<string, Item>();
  for (const item of g.state.bag) {
    if (!canWear(levels, item) || !isUpgrade(g, item)) continue;
    const { slot } = KIND[item.kind];
    const rival = best.get(slot);
    const mage = isMage(g.state);
    if (!rival || itemWorth(item, mage) > itemWorth(rival, mage)) best.set(slot, item);
  }
  return [...best.values()];
}
