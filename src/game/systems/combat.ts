import { between, chance, pick, random, whole } from '../../core/rng.ts';
import { ABILITIES, type AbilityId, BURN_TIME, BY_HAND, WEAK_POINT } from '../content/abilities.ts';
import { MEAL_HEALS, materialId } from '../content/materials.ts';
import { BOSS_PETS } from '../content/pets.ts';
import { BOSS, FIELDS, type Field, foeBite, foeGold, foeHp, foeThreat, foeXp, REGIONS } from '../content/world.ts';
import { curioStars, HEART } from '../derive.ts';
import type { GameEvent } from '../events.ts';
import type { Game } from '../game.ts';
import type { Foe } from '../state.ts';
import { befriend } from './finds.ts';
import { earn, learn, store, take } from './growth.ts';
import { lootFoe } from './loot.ts';

type By = Extract<GameEvent, { type: 'hit' }>['by'];
const STAGGER = 2.2;
const DUNGEON_HP = 1.5;

export function meet(g: Game, field: number, boss: boolean): void {
  const { monster } = FIELDS[field] as Field;
  const inside = g.state.task.kind === 'dungeon';
  const max = foeHp(field) * (boss ? BOSS.hp : monster.hp * (inside ? DUNGEON_HP : 1));
  const { act } = g.state;
  act.foe = {
    field,
    boss,
    max,
    hp: max,
    swing: (boss ? BOSS.pace : monster.pace) * 0.7,
    blows: 0,
    windup: 0,
    stun: 0,
    burn: 0,
    burnPower: 0,
  };
  act.phase = 'fight';
  act.met++;
  act.swing = Math.min(act.swing, 0.35);
  g.emit({ type: 'met', boss });
}

/** Takes health from the foe. Returns true when that was the last of it. */
function strike(g: Game, foe: Foe, amount: number, by: By, lucky = false): boolean {
  if (foe.boss) amount *= g.derived.bossPower;
  foe.hp -= amount;
  g.emit({ type: 'hit', amount, lucky, by });
  if (foe.hp > 0) return false;
  fell(g, foe);
  return true;
}

function blow(g: Game, foe: Foe): void {
  const { state, derived: d } = g;
  g.emit({ type: 'swing' });
  const times = d.perks.has('echo') && chance(state, 0.2) ? 2 : 1;
  for (let i = 0; i < times; i++) {
    const lucky = chance(state, d.crit);
    const beam = d.perks.has('beam') && state.hp >= d.maxHp - 0.5 ? 1.4 : 1;
    const amount = d.attack * between(state, 0.8, 1.2) * (lucky ? d.critPower : 1) * beam;
    state.act.blows++;
    if (d.perks.has('leech')) state.hp = Math.min(d.maxHp, state.hp + 0.6);
    if (d.perks.has('toll') && state.act.blows % 10 === 0) foe.stun = Math.max(foe.stun, 1.5);
    if (strike(g, foe, amount, 'blow', lucky)) return;
  }
}

/** The player's own small stab, on top of everything the hero does. */
export function jab(g: Game): boolean {
  const { act } = g.state;
  if (act.phase !== 'fight' || !act.foe) return false;
  strike(g, act.foe, g.derived.attack * 0.2 * between(g.state, 0.8, 1.2), 'click');
  return true;
}

export function useAbility(g: Game, id: AbilityId, byHand: boolean): boolean {
  const { state, derived: d } = g;
  const { act, cooldowns } = state;
  const { foe } = act;
  if (act.phase !== 'fight' || !foe || (cooldowns[id] ?? 0) > 0 || !d.abilities.includes(id)) return false;
  const ability = ABILITIES[id];
  cooldowns[id] = ability.cooldown * d.cooldown;
  g.emit({ type: 'ability', id, byHand });
  if (id === 'shield') {
    act.shield = 1.1;
    return true;
  }
  let power = ability.power * d.abilityPower * (byHand ? BY_HAND : 1);
  const right = foe.boss && foe.windup > 0 && REGIONS[Math.floor(foe.field / 3)]?.dungeon.treasure === id;
  if (right && (byHand || chance(state, 0.3))) {
    power *= WEAK_POINT.power;
    foe.windup = 0;
    foe.stun = WEAK_POINT.stun;
    state.counts.weak++;
    g.emit({ type: 'weak', id });
  }
  if (ability.stun) foe.stun = Math.max(foe.stun, foe.boss ? ability.stun * 0.5 : ability.stun);
  if (ability.stun && foe.windup > 0 && id !== 'grapnel') foe.windup = 0;
  if (ability.burn) {
    foe.burn = BURN_TIME;
    foe.burnPower = (d.attack * ability.burn * d.abilityPower * (byHand ? BY_HAND : 1)) / BURN_TIME;
  }
  const lucky = chance(state, d.crit);
  strike(g, foe, d.attack * power * between(state, 0.9, 1.1) * (lucky ? d.critPower : 1), id, lucky);
  return true;
}

function eat(g: Game): void {
  const { state, derived: d } = g;
  const missing = d.maxHp - state.hp;
  // The smallest meal that does the job; otherwise the best there is.
  let choice = -1;
  for (let tier = 0; tier < MEAL_HEALS.length; tier++) {
    if (!state.bank[materialId('meal', tier)]) continue;
    choice = tier;
    if ((MEAL_HEALS[tier] as number) * d.heal >= missing * 0.8) break;
  }
  if (choice < 0) return;
  take(g, materialId('meal', choice), 1);
  heal(g, (MEAL_HEALS[choice] as number) * d.heal, 'meal');
  state.act.chew = 2.4;
}

function heal(g: Game, amount: number, by: Extract<GameEvent, { type: 'heal' }>['by']): void {
  const { state, derived } = g;
  const given = Math.min(amount, derived.maxHp - state.hp);
  if (given <= 0) return;
  state.hp += given;
  g.emit({ type: 'heal', amount: given, by });
}

/** What a blow takes at this guard, before luck: the bite itself when guard equals threat. */
export const taken = (threat: number, guard: number): number => Math.min(6, Math.max(0.1, (threat / guard) ** 0.9));

function hurt(g: Game, foe: Foe, heavy: boolean): void {
  const { state, derived: d } = g;
  const { act } = state;
  if (act.shield > 0 || (heavy && chance(state, 0.2))) {
    act.shield = 0;
    state.counts.blocks++;
    if (heavy) foe.stun = STAGGER;
    g.emit({ type: 'blocked', heavy });
    return;
  }
  const { monster } = FIELDS[foe.field] as Field;
  const bite = foeBite(foe.field) * (foe.boss ? BOSS.bite * (heavy ? BOSS.slam : 1) : monster.bite);
  const amount = bite * taken(foeThreat(foe.field), d.guard) * between(state, 0.8, 1.2);
  state.hp -= amount;
  g.emit({ type: 'hurt', amount, heavy });
  if (state.hp <= 0) {
    if (state.fairies > 0) {
      state.fairies--;
      state.hp = 0;
      heal(g, d.maxHp, 'fairy');
    } else {
      state.hp = 0;
      state.counts.deaths++;
      act.phase = 'down';
      act.left = act.total = 8;
      act.foe = null;
      g.emit({ type: 'down' });
      return;
    }
  }
  if (d.perks.has('thorns')) strike(g, foe, d.attack * 0.6, 'thorns');
}

function foeActs(g: Game, foe: Foe, dt: number): void {
  if (foe.stun > 0) {
    foe.stun -= dt;
    return;
  }
  if (foe.windup > 0) {
    foe.windup -= dt;
    if (foe.windup <= 0) {
      foe.windup = 0;
      foe.swing = BOSS.pace;
      hurt(g, foe, true);
    }
    return;
  }
  foe.swing -= dt;
  if (foe.swing > 0) return;
  foe.blows++;
  if (foe.boss && foe.blows % BOSS.every === 0) {
    foe.windup = BOSS.windup;
    g.emit({ type: 'windup' });
    return;
  }
  foe.swing = foe.boss ? BOSS.pace : (FIELDS[foe.field] as Field).monster.pace;
  hurt(g, foe, false);
}

/** One slice of a fight. The foe may be gone at any point, so every step looks again. */
export function fight(g: Game, dt: number): void {
  const { state } = g;
  const { act } = state;
  const foe = act.foe;
  if (!foe) return;
  if (foe.burn > 0) {
    const before = Math.ceil(foe.burn);
    foe.burn -= dt;
    if (Math.ceil(foe.burn) < before && strike(g, foe, foe.burnPower, 'burn')) return;
  }
  act.swing -= dt;
  if (act.swing <= 0) {
    act.swing += g.derived.swing;
    blow(g, foe);
    if (act.foe !== foe) return;
  }
  act.pause -= dt;
  if (act.pause <= 0) {
    for (const id of g.derived.abilities) {
      if (!state.auto[id] || (state.cooldowns[id] ?? 0) > 0) continue;
      useAbility(g, id, false);
      act.pause = 1.2;
      break;
    }
    if (act.foe !== foe) return;
  }
  foeActs(g, foe, dt);
  if (act.phase !== 'fight') return;
  if (act.chew <= 0 && state.hp < g.derived.maxHp * 0.5) eat(g);
}

function fell(g: Game, foe: Foe): void {
  const { state, derived: d } = g;
  const { act, counts } = state;
  const { field, boss } = foe;
  const region = Math.floor(field / 3);
  act.foe = null;
  const doubled = state.buffs.bounty ? 2 : 1;
  const inside = state.task.kind === 'dungeon';

  const gold =
    foeGold(field) * (boss ? BOSS.gold : 1) * between(state, 0.7, 1.3) * (1 + d.stats.greed) * doubled +
    d.rate * (boss ? 60 : 1.5) * (state.buffs.fortune ? 1 / 7 : 1);
  earn(g, gold);
  counts.kills++;
  g.emit({ type: 'slain', field, boss, gold });

  const xp = foeXp(field) * (boss ? BOSS.xp : (FIELDS[field] as Field).monster.hp * (inside ? DUNGEON_HP : 1)) * doubled;
  const [sword, guard] = state.stance === 'bold' ? [0.7, 0] : state.stance === 'wary' ? [0, 0.7] : [0.35, 0.35];
  if (sword) learn(g, 'sword', xp * sword);
  if (guard) learn(g, 'guard', xp * guard);
  learn(g, 'vigor', xp * 0.3);
  if (chance(state, 0.2)) heal(g, HEART, 'heart');

  lootFoe(g, field, boss);
  if (boss) {
    state.bosses[region] = (state.bosses[region] as number) + 1;
    if (state.bosses[region] === 1) {
      g.changed();
      state.hp = g.derived.maxHp;
      g.emit({ type: 'region', region });
    }
    if (chance(state, (1 / 120) * (1 + d.stats.luck))) befriend(g, BOSS_PETS[region] as string);
  } else {
    const kills = (state.kills[field] as number) + 1;
    state.kills[field] = kills;
    if (kills === FIELDS[field]?.clear) g.emit(field % 3 === 2 ? { type: 'key', region } : { type: 'opened', field: field + 1 });
    if (chance(state, (1 / 55) * (1 + d.stats.luck))) findCurio(g, field);
    countBounty(g, field);
  }
}

function findCurio(g: Game, field: number): void {
  const { curios } = g.state;
  const before = curioStars(curios[field] as number);
  curios[field] = (curios[field] as number) + 1;
  const stars = curioStars(curios[field] as number);
  if (stars > before) g.changed();
  g.emit({ type: 'curio', field, stars, more: stars > before });
}

// ---- Bounties: one posted at a time, always for somewhere you can go

export function postBounty(g: Game): void {
  const { state } = g;
  const open = FIELDS.map((_, i) => i).filter((i) => g.fieldOpen(i));
  const near = open.slice(-4);
  state.bounty = { field: pick(state, near), need: whole(state, 4, 8) * 5, have: 0 };
}

function countBounty(g: Game, field: number): void {
  const { state } = g;
  const { bounty } = state;
  if (!bounty) {
    if ((state.kills[0] as number) >= (FIELDS[0] as Field).clear) postBounty(g);
    return;
  }
  if (bounty.field !== field || ++bounty.have < bounty.need) return;
  const gold = foeGold(field) * bounty.need * 1.5 + g.derived.rate * 90;
  earn(g, gold);
  state.counts.bounties++;
  g.emit({ type: 'bounty', field, gold });
  if (random(state) < 0.5) store(g, materialId('bar', Math.floor(field / 3)), 5);
  lootFoe(g, field, false);
  postBounty(g);
}
