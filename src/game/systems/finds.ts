import { between, chance, random } from '../../core/rng.ts';
import { PETS } from '../content/pets.ts';
import { type SongId, SPOTS, STONE_SONGS } from '../content/secrets.ts';
import { tierOfField } from '../content/tiers.ts';
import { foeGold } from '../content/world.ts';
import type { Game } from '../game.ts';
import { earn } from './growth.ts';
import { lootChest, lootMap } from './loot.ts';
import { lasting, teach } from './magic.ts';

// ---- Spots: things in the scenery that a treasure opens

const regionOfRoom = (room: string): number => {
  const [kind, n] = room.split('-') as [string, string];
  return kind === 'field' ? Math.floor((Number(n) - 1) / 3) : Number(n) - 1;
};

export function openSpot(g: Game, room: string): boolean {
  const { state } = g;
  const spot = SPOTS.find((s) => s.room === room);
  if (!spot || state.spots.includes(room) || !state.treasures.includes(spot.tool)) return false;
  state.spots.push(room);
  g.changed();
  g.emit({ type: 'spot', room, gives: spot.gives });
  if (spot.gives === 'piece') {
    state.pieces++;
    g.changed();
    if (state.pieces % 4 === 0) state.hp = g.derived.maxHp;
    g.emit({ type: 'heartpiece', pieces: state.pieces });
  } else if (spot.gives === 'bottle') {
    state.bottles++;
    state.fairies++;
  } else if (spot.gives === 'song') teach(g, STONE_SONGS[regionOfRoom(room)] as SongId);
  else for (let i = 0; i < 3; i++) lootChest(g, regionOfRoom(room) * 2 + 1, 'secret');
  return true;
}

/** Digs where the map says, or anywhere near enough. */
export function dig(g: Game, field: number, x: number, y: number): boolean {
  const { map, counts } = g.state;
  if (!map || map.field !== field || Math.hypot(map.x - x, map.y - y) > 13) return false;
  g.state.map = null;
  counts.maps++;
  g.emit({ type: 'dug', field });
  lootMap(g, field);
  return true;
}

export function befriend(g: Game, id: string): void {
  const { state } = g;
  if (state.pets.includes(id) || !PETS[id]) return;
  state.pets.push(id);
  state.pet ??= id;
  g.changed();
  g.emit({ type: 'pet', id });
}

// ---- Wisps: small lights that drift by and reward whoever is looking

const SHOWN = 16;
const fishing = ({ state: { task, act } }: Game): boolean => task.kind === 'job' && task.job === 'fish' && act.phase === 'work';

export function drift(g: Game, dt: number): void {
  const { wisp, wishes } = g.state;
  if (wisp.left > 0) {
    wisp.left -= dt;
    if (wisp.left <= 0) g.emit({ type: 'wisp', shown: false });
    return;
  }
  wisp.next -=
    dt *
    (g.derived.perks.has('glow') ? 2 : 1) *
    (wishes.includes('glimmer') ? 1.4 : 1) *
    (g.derived.talents.has('company') && fishing(g) ? 2 : 1);
  if (wisp.next > 0) return;
  wisp.next = between(g.state, 140, 320);
  wisp.left = SHOWN;
  g.emit({ type: 'wisp', shown: true });
}

export function catchWisp(g: Game): boolean {
  const { state } = g;
  if (state.wisp.left <= 0) return false;
  state.wisp.left = 0;
  state.counts.wisps++;
  g.emit({ type: 'wisp', shown: false });
  if (state.fairies < state.bottles && chance(state, 0.4)) {
    state.fairies++;
    g.emit({ type: 'caught', gift: 'fairy', gold: 0 });
    return true;
  }
  const roll = random(state);
  if (roll < 0.4) {
    const gold = 8 + foeGold(g.furthest) * 10 + (state.buffs.fortune ? g.derived.rate / 3 : g.derived.rate) * 60;
    earn(g, gold);
    g.emit({ type: 'caught', gift: 'purse', gold });
    return true;
  }
  const [gift, time] = roll < 0.65 ? (['hurry', 45] as const) : roll < 0.8 ? (['fortune', 60] as const) : (['bounty', 90] as const);
  state.buffs[gift] = Math.max(state.buffs[gift] ?? 0, time * lasting(g));
  g.changed();
  g.emit({ type: 'caught', gift, gold: 0 });
  return true;
}

/** Cutting grass and breaking pots. The scenery decides how fast it grows back. */
export function cut(g: Game): number {
  const { state } = g;
  state.counts.cut++;
  const gold = chance(state, 0.7) ? foeGold(g.furthest) * between(state, 0.3, 0.8) : 0;
  if (gold) earn(g, gold);
  else state.hp = Math.min(g.derived.maxHp, state.hp + 5);
  g.emit({ type: 'cut', gold });
  return gold;
}
export { tierOfField };
