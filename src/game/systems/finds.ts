import { between, chance, random } from '../../core/rng.ts';
import { PETS } from '../content/pets.ts';
import { FIELDS, type Field, foeGold } from '../content/world.ts';
import type { Game } from '../game.ts';
import { earn } from './growth.ts';
import { lootChest } from './loot.ts';

// ---- Secrets: things in the scenery that a treasure opens

export function openSecret(g: Game, field: number): boolean {
  const { state } = g;
  const { secret } = FIELDS[field] as Field;
  if (state.secrets.includes(field) || !state.treasures.includes(secret.tool)) return false;
  state.secrets.push(field);
  g.emit({ type: 'secret', field, gives: secret.gives });
  if (secret.gives === 'piece') {
    state.pieces++;
    g.changed();
    if (state.pieces % 4 === 0) state.hp = g.derived.maxHp;
    g.emit({ type: 'heartpiece', pieces: state.pieces });
  } else if (secret.gives === 'bottle') {
    state.bottles++;
    state.fairies++;
  } else for (let i = 0; i < 3; i++) lootChest(g, field + 2, 'secret');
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

export function drift(g: Game, dt: number): void {
  const { wisp, perks } = g.state;
  if (wisp.left > 0) {
    wisp.left -= dt;
    if (wisp.left <= 0) g.emit({ type: 'wisp', shown: false });
    return;
  }
  wisp.next -= dt * (g.derived.perks.has('glow') ? 2 : 1) * (perks.includes('glimmer') ? 1.4 : 1);
  if (wisp.next > 0) return;
  wisp.next = between(g.state, 110, 260);
  wisp.left = SHOWN;
  g.emit({ type: 'wisp', shown: true });
}

export function catchWisp(g: Game): boolean {
  const { state } = g;
  if (state.wisp.left <= 0) return false;
  state.wisp.left = 0;
  state.counts.wisps++;
  g.emit({ type: 'wisp', shown: false });
  if (state.fairies < state.bottles && chance(state, 0.35)) {
    state.fairies++;
    g.emit({ type: 'caught', gift: 'fairy', gold: 0 });
    return true;
  }
  const roll = random(state);
  if (roll < 0.42) {
    const best = FIELDS.reduce((top, _, i) => (g.fieldOpen(i) ? i : top), 0);
    const gold = 25 + foeGold(best) * 12 + (state.buffs.fortune ? g.derived.rate / 7 : g.derived.rate) * 240;
    earn(g, gold);
    g.emit({ type: 'caught', gift: 'purse', gold });
    return true;
  }
  const [gift, time] = roll < 0.65 ? (['hurry', 45] as const) : roll < 0.85 ? (['fortune', 50] as const) : (['bounty', 90] as const);
  state.buffs[gift] = Math.max(state.buffs[gift] ?? 0, time);
  g.changed();
  g.emit({ type: 'caught', gift, gold: 0 });
  return true;
}

/** Cutting grass and breaking pots. The scenery decides how fast it grows back. */
export function cut(g: Game): number {
  const { state } = g;
  state.counts.cut++;
  const best = FIELDS.reduce((top, _, i) => (g.fieldOpen(i) ? i : top), 0);
  const gold = chance(state, 0.7) ? foeGold(best) * between(state, 0.3, 0.9) + g.derived.rate * 2 : 0;
  if (gold) earn(g, gold);
  else state.hp = Math.min(g.derived.maxHp, state.hp + 5);
  g.emit({ type: 'cut', gold });
  return gold;
}
