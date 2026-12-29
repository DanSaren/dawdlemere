import { ENCHANTS, type EnchantId, enchantPrice, rankAt } from '../content/enchants.ts';
import { type Item, KIND } from '../content/items.ts';
import { materialId, workXp } from '../content/materials.ts';
import { POTION_TIME } from '../content/potions.ts';
import { SONG_IDS, SONGS, type SongId } from '../content/secrets.ts';
import type { Game } from '../game.ts';
import { water } from './farm.ts';
import { type Price, pay, practise, take } from './growth.ts';

// ---- Enchanting: one enchantment to a piece, and the last one stays

export function enchantOrder(g: Game, item: Item): Price & { rank: number } {
  const rank = rankAt(g.derived.levels.magic);
  const { gold, runes } = enchantPrice(item.tier, rank);
  return { rank, gold, goods: [{ id: materialId('rune', item.tier), count: runes }] };
}
export const enchantsFor = (item: Item): EnchantId[] =>
  (Object.keys(ENCHANTS) as EnchantId[]).filter((id) => ENCHANTS[id].slots.includes(KIND[item.kind].slot));

export function enchant(g: Game, item: Item, id: EnchantId): boolean {
  const order = enchantOrder(g, item);
  if (!enchantsFor(item).includes(id) || g.derived.levels.magic < ENCHANTS[id].level) return false;
  if (item.enchant?.id === id && item.enchant.rank >= order.rank) return false;
  if (!pay(g, order)) return false;
  item.enchant = { id, rank: order.rank };
  g.state.counts.enchanted++;
  g.changed();
  practise(g, 'magic', workXp(item.tier) * (order.goods[0]?.count ?? 1) * 0.9, item.tier);
  g.emit({ type: 'enchanted', item, id, rank: order.rank });
  return true;
}

// ---- Potions: a list of what to keep drinking

export const lasting = (g: Game): number => (g.state.wishes.includes('wicks') ? 1.5 : 1);

export function toggleDrink(g: Game, tier: number): void {
  const { drink } = g.state;
  const at = drink.indexOf(tier);
  if (at >= 0) drink.splice(at, 1);
  else {
    drink.push(tier);
    while (drink.length > g.derived.flasks) drink.shift();
  }
}

export function potionTick(g: Game, dt: number): void {
  const { state } = g;
  if (state.flasks.length) {
    for (const f of state.flasks) f.left -= dt;
    if (state.flasks.some((f) => f.left <= 0)) {
      state.flasks = state.flasks.filter((f) => f.left > 0);
      g.changed();
    }
  }
  if (state.flasks.length >= g.derived.flasks) return;
  for (const tier of state.drink) {
    if (state.flasks.some((f) => f.tier === tier) || !take(g, materialId('potion', tier), 1)) continue;
    state.flasks.push({ tier, left: POTION_TIME * lasting(g) });
    state.counts.drunk++;
    g.changed();
    g.emit({ type: 'drunk', tier });
    return;
  }
}

// ---- Songs on the reed pipe

/** The pipe turns up once the first bell rings again. */
export const hasPipe = (g: Game): boolean => g.derived.bells > 0;

export function teach(g: Game, id: SongId): void {
  if (g.state.songs.includes(id)) return;
  g.state.songs.push(id);
  g.changed();
  g.emit({ type: 'song', id, learnt: true });
}

/** Five notes in a row. Whoever gets them right knows the song, taught or not. */
export function play(g: Game, notes: string): SongId | null {
  const { state } = g;
  const id = SONG_IDS.find((s) => notes.endsWith(SONGS[s].notes));
  if (!id || !hasPipe(g)) return null;
  teach(g, id);
  if ((state.rests[id] ?? 0) > 0) return id;
  state.rests[id] = SONGS[id].rest;
  if (id === 'rain') water(g, 1 / 3);
  else if (id === 'reel') state.buffs.reel = 300;
  else if (id === 'cradle') {
    if (state.act.foe) state.act.foe.stun = Math.max(state.act.foe.stun, 8);
    state.hp = Math.min(g.derived.maxHp, state.hp + g.derived.maxHp * 0.6);
  } else if (id === 'hunt') state.lured = true;
  else if (id === 'wick') state.wisp.next = 0;
  else for (const a in state.cooldowns) state.cooldowns[a as keyof typeof state.cooldowns] = 0;
  g.changed();
  g.emit({ type: 'song', id, learnt: false });
  return id;
}
