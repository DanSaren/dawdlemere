import { between, chance, pick, random, whole } from '../../core/rng.ts';
import { type AbilityId, BURN_TIME, BY_HAND, WEAK_POINT } from '../content/abilities.ts';
import { ENCHANTS, type EnchantId } from '../content/enchants.ts';
import { SLOTS, type Slot } from '../content/items.ts';
import { MEAL_HEALS, materialId, workXp } from '../content/materials.ts';
import { BOSS_PETS } from '../content/pets.ts';
import { APPROACH, CASTS, SPARK, SPELLS, WASHED } from '../content/spells.ts';
import { tierOfField } from '../content/tiers.ts';
import { BOSS, BOSS_HP, ELITE, FIELDS, type Field, foeBite, foeGold, foeHp, foeThreat, foeXp, REGIONS } from '../content/world.ts';
import { curioStars, HEART, isMage, loaded } from '../derive.ts';
import type { GameEvent } from '../events.ts';
import type { Game } from '../game.ts';
import type { Foe } from '../state.ts';
import { befriend } from './finds.ts';
import { earn, foeInterest, learn, store, take } from './growth.ts';
import { lootFoe } from './loot.ts';

type By = Extract<GameEvent, { type: 'hit' }>['by'];
const STAGGER = 2.2;
const DUNGEON_HP = 1.5;
const PHOENIX = 240;

const isElite = (g: Game, field: number): boolean => {
  const { state } = g;
  if ((state.kills[field] as number) < ELITE.after) return false;
  if (state.lured) {
    state.lured = false;
    return true;
  }
  return chance(state, ELITE.odds * g.derived.scent);
};

export function meet(g: Game, field: number, boss: boolean): void {
  const { monster, elite: named } = FIELDS[field] as Field;
  const inside = g.state.task.kind === 'dungeon';
  const elite = !boss && !inside && isElite(g, field);
  const bulk = boss
    ? (BOSS_HP[Math.floor(field / 3)] as number)
    : elite
      ? ELITE.hp * (named.trait === 'stout' ? 1.4 : 1)
      : monster.hp * (inside ? DUNGEON_HP : 1);
  const max = foeHp(field) * bulk;
  const { act } = g.state;
  act.foe = { field, boss, elite, max, hp: max, swing: 0, blows: 0, windup: 0, reach: 0, calm: true, stun: 0, burn: 0, burnPower: 0 };
  // Whoever casts begins from afar, and is left alone until somebody has run all that way, and arrives angry.
  const afar = isMage(g.state);
  if (afar) act.foe.reach = (APPROACH * pace(act.foe)) / 2.2;
  act.foe.swing = pace(act.foe) * (afar ? 0.3 : 0.7);
  act.phase = 'fight';
  act.met++;
  act.held = 0;
  act.blows = 0;
  act.swing = Math.min(act.swing, 0.35);
  g.emit({ type: 'met', boss, elite, field });
}

/** Seconds between the blows of a foe. */
const pace = (foe: Foe): number => {
  const { monster, elite } = FIELDS[foe.field] as Field;
  return foe.boss ? BOSS.pace : monster.pace * (foe.elite && elite.trait === 'swift' ? 0.7 : 1);
};
const biteOf = (foe: Foe, heavy: boolean): number => {
  const { monster, elite } = FIELDS[foe.field] as Field;
  if (foe.boss) return BOSS.bite * (heavy ? BOSS.slam : 1);
  return monster.bite * (foe.elite ? ELITE.bite * (elite.trait === 'fierce' ? 1.35 : 1) : 1);
};

/** The summed strength of an enchantment that has rules of its own. */
function woven(g: Game, id: EnchantId): number {
  let sum = 0;
  for (const slot of SLOTS as readonly Slot[]) {
    const enchant = g.state.gear[slot]?.enchant;
    if (enchant?.id === id) sum += enchant.rank * ENCHANTS[id].per;
  }
  return sum;
}

/** Takes health from the foe. Returns true when that was the last of it. */
function strike(g: Game, foe: Foe, amount: number, by: By, lucky = false): boolean {
  const { derived: d, state } = g;
  if (foe.boss || foe.elite) amount *= d.bossPower * (1 + 0.004 * d.levels.hunt);
  else if (state.bounty?.field === foe.field) amount *= 1 + 0.004 * d.levels.hunt;
  if (d.perks.has('finisher') && foe.hp < foe.max * 0.2) amount *= 2;
  if (d.talents.has('neighbours')) amount *= 1 + 0.03 * curioStars(state.curios[foe.field] ?? 0);
  if (d.talents.has('beans') && state.hp > d.maxHp * 0.75) amount *= 1.1;
  foe.hp -= amount;
  if (foe.hp <= 0) state.act.spill = by === 'blow' && d.talents.has('follow') ? Math.min(-foe.hp, 2 * d.attack) : 0;
  else if (d.talents.has('lastword') && foe.hp < foe.max * (foe.boss ? 0.05 : 0.1)) foe.hp = 0;
  foe.calm = false;
  g.emit({ type: 'hit', amount, lucky, by });
  if (foe.hp > 0) return false;
  fell(g, foe);
  return true;
}

function smoulder(foe: Foe, power: number): void {
  foe.burnPower = foe.burn > 0 ? Math.max(foe.burnPower, power) : power;
  foe.burn = Math.max(foe.burn, 3);
}

/** Takes a cast out of the rune in the staff, or puts in a new rune. Returns true for the very last cast of one. */
function load(g: Game): boolean {
  const { state } = g;
  const { charge } = state;
  const spell = g.derived.spell ?? SPARK;
  if (spell === SPARK) return false;
  if (charge.tier !== spell || charge.left <= 0) {
    take(g, materialId('rune', spell), 1);
    Object.assign(charge, { tier: spell, left: CASTS });
  }
  const { talents } = g.derived;
  if (talents.has('thrift') && chance(state, 0.25)) return false;
  charge.left--;
  return charge.left <= 0 && talents.has('dregs');
}
/** What a spell does besides hurting. */
function afterglow(g: Game, foe: Foe, spell: number, amount: number): void {
  const does = SPELLS[spell]?.does;
  const more = g.derived.talents.has('weather') ? 2 : 1;
  if (does === 'slow') foe.swing += 0.14 * more;
  else if (does === 'burn') smoulder(foe, amount * 0.08 * more);
  else if (does === 'hold' && foe.stun <= 0 && chance(g.state, 0.12 * more)) foe.stun = foe.boss ? 0.4 : 0.9;
  else if (does === 'push' && !foe.boss && foe.reach <= 0 && chance(g.state, 0.2 * more)) foe.reach = WASHED;
}

function blow(g: Game, foe: Foe): void {
  const { state, derived: d } = g;
  const { spell } = d;
  let dregs = false;
  if (spell === null) g.emit({ type: 'swing' });
  else {
    dregs = load(g);
    g.emit({ type: 'cast', spell });
    // The last rune of its kind: from the next cast on it is something else.
    if (!loaded(state, spell) && spell !== SPARK) {
      g.changed();
      // Once in a while is enough: single runes turn up all the time.
      if (state.time - (state.marks.empty ?? -1e9) > 300) g.emit({ type: 'spent', spell, next: g.derived.spell ?? SPARK });
      state.marks.empty = state.time;
    }
  }
  const again = (d.perks.has('echo') ? 0.2 : 0) + (spell !== null && d.talents.has('second') ? 0.2 : 0);
  const times = again && chance(state, again) ? 2 : 1;
  const flame = woven(g, 'flame') + (d.perks.has('ember') ? 0.18 : 0);
  const [thirst, storm] = [woven(g, 'thirst'), woven(g, 'storm')];
  for (let i = 0; i < times; i++) {
    const lucky = chance(state, d.crit) || (state.act.blows === 0 && d.talents.has('opener'));
    const beam = d.perks.has('beam') && state.hp >= d.maxHp - 0.5 ? 1.4 : 1;
    const amount = d.attack * between(state, 0.8, 1.2) * (lucky ? d.critPower : 1) * beam * (dregs ? 2 : 1) + state.act.spill;
    state.act.spill = 0;
    state.act.blows++;
    if (lucky && d.talents.has('unsteady')) foe.swing += 0.25;
    if (d.perks.has('leech')) state.hp = Math.min(d.maxHp, state.hp + d.maxHp * 0.008);
    if (thirst) state.hp = Math.min(d.maxHp, state.hp + d.maxHp * thirst);
    if (d.perks.has('toll') && state.act.blows % 10 === 0) foe.stun = Math.max(foe.stun, 1.5);
    if (state.gear.weapon?.kind === 'hammer' && chance(state, 0.1)) foe.stun = Math.max(foe.stun, foe.boss ? 0.5 : 1);
    if (flame) smoulder(foe, (amount * flame) / 3);
    if (strike(g, foe, amount, 'blow', lucky)) return;
    if (spell !== null) afterglow(g, foe, spell, amount);
    if (storm && chance(state, storm) && strike(g, foe, d.attack * 1.8, 'storm')) return;
    if (d.perks.has('storm') && state.act.blows % 7 === 0 && strike(g, foe, d.attack * 2.5, 'storm')) return;
  }
}

/** The player's own small stab, on top of everything the hero does. */
export function jab(g: Game): boolean {
  const { act } = g.state;
  if (act.phase !== 'fight' || !act.foe) return false;
  strike(g, act.foe, g.derived.attack * 0.12 * between(g.state, 0.8, 1.2), 'click');
  return true;
}

export function useAbility(g: Game, id: AbilityId, byHand: boolean): boolean {
  const { state, derived: d } = g;
  const { act, cooldowns } = state;
  const { foe } = act;
  if (act.phase !== 'fight' || !foe || (cooldowns[id] ?? 0) > 0 || !d.abilities.includes(id)) return false;
  const ability = g.ability(id);
  cooldowns[id] = g.cooldown(id);
  g.emit({ type: 'ability', id, byHand });
  if (id === 'shield') {
    act.shield = 1.1;
    return true;
  }
  // A spell grows a little further with Magic, a breather with the practice of whoever takes it.
  const { levels } = d;
  const skilled = ability.spell ? levels.magic : ability.heals ? levels.attack : 0;
  const strength = (1 + 0.01 * skilled) * d.abilityPower * (byHand ? BY_HAND : 1);
  if (ability.spell) learn(g, 'magic', workXp(tierOfField(foe.field)) * 0.5 * foeInterest(g, 'magic', foe.field));
  if (ability.heals) {
    heal(g, d.maxHp * ability.heals * strength, 'spell');
    return true;
  }
  let power = ability.power * strength;
  const right = foe.boss && foe.windup > 0 && REGIONS[Math.floor(foe.field / 3)]?.dungeon.treasure === id;
  if (right && (byHand || chance(state, 0.3))) {
    power *= WEAK_POINT.power;
    foe.windup = 0;
    foe.stun = WEAK_POINT.stun;
    state.counts.weak++;
    g.emit({ type: 'weak', id });
  }
  const tough = foe.boss || foe.elite;
  if (ability.stun) foe.stun = Math.max(foe.stun, tough ? ability.stun * 0.5 : ability.stun);
  if (ability.stun && foe.windup > 0 && id !== 'grapnel') foe.windup = 0;
  if (ability.burn) {
    foe.burn = BURN_TIME;
    foe.burnPower = Math.max(foe.burnPower, (d.attack * ability.burn * strength) / BURN_TIME);
  }
  if (ability.push && !foe.boss && foe.reach <= 0) foe.reach = WASHED;
  const lucky = ability.sure === true || chance(state, d.crit);
  strike(g, foe, d.attack * power * between(state, 0.9, 1.1) * (lucky ? d.critPower : 1), id, lucky);
  if (act.foe !== foe && d.talents.has('encore')) cooldowns[id] = (cooldowns[id] ?? 0) / 2;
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
  state.act.chew = d.talents.has('sandwich') ? 1.2 : 2.4;
  if (!d.talents.has('wellfed')) return;
  state.buffs.fed = 120;
  g.changed();
}

function heal(g: Game, amount: number, by: Extract<GameEvent, { type: 'heal' }>['by']): void {
  const { state, derived } = g;
  const given = Math.min(amount, derived.maxHp - state.hp);
  if (given <= 0) return;
  state.hp += given;
  g.emit({ type: 'heal', amount: given, by });
}

/** What a blow takes at this guard, before luck: the bite itself when guard equals threat. */
export const taken = (threat: number, guard: number): number => Math.min(6, Math.max(0.08, threat / guard));

function hurt(g: Game, foe: Foe, heavy: boolean): void {
  const { state, derived: d } = g;
  const { act } = state;
  const watchful = d.talents.has('watchful') ? 0.55 : 0.2;
  const parry = d.talents.has('steady') ? 1 / 5 : d.talents.has('parry') ? 1 / 8 : 0;
  if (act.shield > 0 || (heavy ? chance(state, watchful) : parry && chance(state, parry))) {
    act.shield = 0;
    state.counts.blocks++;
    if (heavy) {
      foe.stun = STAGGER;
      act.held++;
    }
    g.emit({ type: 'blocked', heavy });
    if (d.talents.has('gather')) state.hp = Math.min(d.maxHp, state.hp + d.maxHp * 0.03);
    const back = (d.talents.has('riposte') ? 0.8 : 0) + (d.perks.has('mirror') ? 3 : 0);
    if (back) strike(g, foe, d.attack * back, 'thorns');
    return;
  }
  const guard = d.guard * (d.perks.has('bulwark') && state.hp < d.maxHp / 2 ? 1.4 : 1);
  const softer = (d.talents.has('braced') && !foe.landed ? 2 / 3 : 1) * (d.talents.has('unmoved') && (foe.boss || foe.elite) ? 0.75 : 1);
  foe.landed = true;
  const amount = foeBite(foe.field) * biteOf(foe, heavy) * taken(foeThreat(foe.field), guard) * between(state, 0.8, 1.2) * softer;
  state.hp -= amount;
  g.emit({ type: 'hurt', amount, heavy });
  if (state.hp <= 0 && !saved(g, foe)) return;
  const back = (d.perks.has('thorns') ? 0.6 : 0) + woven(g, 'thorns');
  if (back) strike(g, foe, d.attack * back, 'thorns');
}

/** Whether something keeps the hero standing. */
function saved(g: Game, foe: Foe): boolean {
  const { state, derived: d } = g;
  const { act } = state;
  if (d.talents.has('nottoday') && !foe.cheated) {
    foe.cheated = true;
    state.hp = d.maxHp * 0.1;
    g.emit({ type: 'boon', id: 'nottoday', gold: 0 });
    return true;
  }
  if (d.perks.has('phoenix') && state.phoenix <= 0) {
    state.phoenix = PHOENIX;
    state.hp = d.maxHp / 2;
    g.emit({ type: 'shrugged' });
    return true;
  }
  if (state.fairies > 0) {
    if (d.talents.has('fairyfriend') && chance(state, 0.5)) g.emit({ type: 'boon', id: 'fairyfriend', gold: 0 });
    else state.fairies--;
    state.hp = 0;
    heal(g, d.maxHp, 'fairy');
    return true;
  }
  state.hp = 0;
  state.counts.deaths++;
  act.phase = 'down';
  act.left = act.total = d.talents.has('tough') ? 6 : 12;
  act.foe = null;
  g.emit({ type: 'down', elite: foe.elite });
  return false;
}

function foeActs(g: Game, foe: Foe, dt: number): void {
  // Nobody starts a fight here but the hero.
  if (foe.calm) return;
  if (foe.elite && FIELDS[foe.field]?.elite.trait === 'mending') foe.hp = Math.min(foe.max, foe.hp + foe.max * 0.004 * dt);
  if (foe.stun > 0) {
    foe.stun -= dt;
    return;
  }
  if (foe.reach > 0) {
    foe.reach -= dt;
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
  foe.swing -= dt / (1 + woven(g, 'frost'));
  if (foe.swing > 0) return;
  foe.blows++;
  if (foe.boss && foe.blows % BOSS.every === 0) {
    foe.windup = BOSS.windup;
    g.emit({ type: 'windup' });
    return;
  }
  foe.swing = pace(foe);
  hurt(g, foe, false);
}

/** One slice of a fight. The foe may be gone at any point, so every step looks again. */
export function fight(g: Game, dt: number): void {
  const { state } = g;
  const { act } = state;
  const foe = act.foe;
  if (!foe) return;
  // Fights saved by an older version know nothing of distance.
  foe.reach ??= 0;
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
      if (g.ability(id).heals && state.hp > g.derived.maxHp * 0.6) continue;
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

/** Shares the experience of a fight among the skills that took part. */
function trainFighting(g: Game, field: number, xp: number): void {
  const { state } = g;
  const [strong, safe] = state.stance === 'bold' ? [1, 0] : state.stance === 'wary' ? [0, 1] : [0.5, 0.5];
  const arm = isMage(state) ? 'magic' : 'attack';
  for (const [skill, share] of [
    [arm, strong],
    ['defence', safe],
    ['health', 0.35],
  ] as const)
    learn(g, skill, xp * share * foeInterest(g, skill, field));
}

function fell(g: Game, foe: Foe): void {
  const { state, derived: d } = g;
  const { act, counts } = state;
  const { field, boss, elite } = foe;
  const region = Math.floor(field / 3);
  act.foe = null;
  const doubled = state.buffs.bounty ? 2 : 1;
  const inside = state.task.kind === 'dungeon';
  const size = boss ? BOSS : elite ? ELITE : null;

  const stuffed = d.perks.has('miser') && chance(state, 0.1) ? 5 : 1;
  const gold = foeGold(field) * (size?.gold ?? 1) * between(state, 0.7, 1.3) * (1 + d.stats.greed) * doubled * stuffed;
  earn(g, gold);
  counts.kills++;
  if (elite) {
    counts.elites++;
    state.elites[field] = (state.elites[field] as number) + 1;
  }
  g.emit({ type: 'slain', field, boss, elite, gold });

  const xp = foeXp(field) * (size?.xp ?? (FIELDS[field] as Field).monster.hp * (inside ? DUNGEON_HP : 1)) * doubled;
  trainFighting(g, field, xp);
  if (elite) learn(g, 'hunt', foeXp(field) * ELITE.xp * 0.8);
  if (elite && !state.lured && d.talents.has('cousin') && chance(state, 0.25)) {
    state.lured = true;
    g.emit({ type: 'boon', id: 'cousin', gold: 0 });
  }
  const big = d.talents.has('bighearted') ? 2 : 1;
  if (chance(state, 0.15 * big)) heal(g, HEART * big, 'heart');

  lootFoe(g, field, boss ? 'boss' : elite ? 'elite' : 'foe');
  if (boss) {
    state.bosses[region] = (state.bosses[region] as number) + 1;
    g.changed();
    if (state.bosses[region] === 1) {
      state.hp = g.derived.maxHp;
      g.emit({ type: 'region', region });
    }
    if (chance(state, (1 / 90) * (1 + d.stats.luck))) befriend(g, BOSS_PETS[region] as string);
  } else {
    const kills = (state.kills[field] as number) + 1;
    state.kills[field] = kills;
    if (kills === FIELDS[field]?.clear) g.emit(field % 3 === 2 ? { type: 'key', region } : { type: 'opened', field: field + 1 });
    const kept = d.talents.has('keepsakes') ? 2 : 1;
    if (chance(state, kept * (elite ? 0.5 : (1 / 70) * (1 + d.stats.luck)))) findCurio(g, field);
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
  const others = open.slice(-4).filter((i) => i !== state.bounty?.field);
  state.bounty = { field: pick(state, others.length ? others : open), need: whole(state, 4, 8) * 5, have: 0 };
}
export const swapPrice = (g: Game): number => (g.derived.talents.has('fairswap') ? 0 : Math.round(foeGold(g.furthest) * 10));
/** Somebody else may have that one. */
export function swapBounty(g: Game): boolean {
  const price = swapPrice(g);
  if (!g.state.bounty || g.state.gold < price) return false;
  g.state.gold -= price;
  postBounty(g);
  return true;
}
/** Once a name is well known, it is paid for as well. */
const renown = (g: Game): number => (g.derived.talents.has('wellknown') ? 2 : 1);
export const bountyGold = (g: Game, field: number, need: number): number => foeGold(field) * need * 1.5 * renown(g);

function countBounty(g: Game, field: number): void {
  const { state } = g;
  const { bounty } = state;
  if (!bounty) {
    if (g.fieldOpen(1)) postBounty(g);
    return;
  }
  if (bounty.field !== field || ++bounty.have < bounty.need) return;
  const gold = bountyGold(g, field, bounty.need);
  earn(g, gold);
  state.counts.bounties++;
  g.emit({ type: 'bounty', field, gold });
  learn(g, 'hunt', foeXp(field) * bounty.need * 0.45);
  const tier = tierOfField(field);
  if (random(state) < 0.5) store(g, materialId('bar', tier), 6 * renown(g));
  else store(g, materialId('rune', tier), 8 * renown(g));
  store(g, materialId('hide', tier), 5 * renown(g));
  postBounty(g);
}
