import { type AbilityId, SPIN_LEVEL } from './content/abilities.ts';
import { FITTINGS, type Item, KIND, type PerkId, RARITY_POWER, SLOTS, STAT_IDS, type Stats, UNIQUES } from './content/items.ts';
import { levelAt, SKILL_IDS, type SkillId } from './content/skills.ts';
import { BUILDINGS, LANTERN_BONUS } from './content/village.ts';
import { CURIO_STARS, FIELDS } from './content/world.ts';
import type { State } from './state.ts';

/** Everything that follows from the state but is not stored in it. Worked out again only when something changes. */
export interface Derived {
  readonly levels: Readonly<Record<SkillId, number>>;
  readonly totalLevel: number;
  readonly stats: Readonly<Stats>;
  readonly perks: ReadonlySet<PerkId>;
  readonly maxHp: number;
  readonly attack: number;
  readonly swing: number;
  readonly guard: number;
  readonly crit: number;
  readonly critPower: number;
  readonly haste: number;
  readonly walk: number;
  readonly heal: number;
  readonly abilityPower: number;
  readonly cooldown: number;
  readonly bossPower: number;
  readonly abilities: readonly AbilityId[];
  /** Gold per second from the village. */
  readonly rate: number;
  readonly rates: Readonly<Record<string, number>>;
}

export const HEART = 10;
const scale = (level: number): number => 1.32 ** (level - 1);

export const itemPower = (i: Item): number => 5 * scale(i.level) * RARITY_POWER[i.rarity] * (KIND[i.kind].power ?? 0);
export const itemGuard = (i: Item): number => 6 * scale(i.level) * RARITY_POWER[i.rarity] * (KIND[i.kind].guard ?? 0);

const WORTH: Stats = { might: 1, ward: 0.7, keen: 1, swift: 1, luck: 0.5, greed: 0.3, wisdom: 0.5, hearty: 0.6 };
/** One number to compare two pieces for the same slot. */
export function itemWorth(i: Item): number {
  const { swing, slot } = KIND[i.kind];
  const base = slot === 'weapon' ? itemPower(i) / (swing as number) : itemGuard(i) || 1;
  let extra = i.unique ? 0.3 : 0;
  for (const id of STAT_IDS) extra += (i.stats[id] ?? 0) * WORTH[id];
  return KIND[i.kind].guard || slot === 'weapon' ? base * (1 + extra) : extra * (1 + i.level * 0.02);
}

export const curioStars = (count: number): number => CURIO_STARS.filter((n) => count >= n).length;

export function gatherStats(state: State): Stats {
  const stats = Object.fromEntries(STAT_IDS.map((id) => [id, 0])) as Stats;
  for (const slot of SLOTS) {
    const item = state.gear[slot];
    if (item) for (const id of STAT_IDS) stats[id] += item.stats[id] ?? 0;
  }
  FIELDS.forEach((field, i) => {
    const { stat, per } = field.monster.curio;
    stats[stat] += per * curioStars(state.curios[i] ?? 0);
  });
  const perk = (id: string): boolean => state.perks.includes(id);
  if (perk('shoes')) stats.swift += 0.1;
  if (perk('wishes')) stats.luck += 0.2;
  if (perk('table')) stats.wisdom += 0.25;
  stats.luck += state.pets.length * 0.03;
  return stats;
}

export function derive(state: State): Derived {
  const levels = Object.fromEntries(SKILL_IDS.map((id) => [id, levelAt(state.xp[id])])) as Record<SkillId, number>;
  const totalLevel = SKILL_IDS.reduce((sum, id) => sum + levels[id], 0);
  const stats = gatherStats(state);
  const perks = new Set<PerkId>();
  for (const slot of SLOTS) {
    const unique = state.gear[slot]?.unique;
    if (unique) perks.add((UNIQUES[unique] as (typeof UNIQUES)[string]).perk);
  }
  const has = (id: string): boolean => state.perks.includes(id);
  const bells = state.bosses.filter((n) => n > 0).length;
  const { stance, fittings, gear } = state;

  const hearts = 3 + Math.floor(levels.vigor / 10) + bells + Math.floor(state.pieces / 4);
  const weapon = gear.weapon;
  const power = weapon ? itemPower(weapon) : 3;
  const armour = SLOTS.reduce((sum, slot) => sum + (gear[slot] ? itemGuard(gear[slot] as Item) : 0), 4);
  const haste = (1 + stats.swift) * (state.buffs.hurry ? 2 : 1);

  const village =
    (1 + totalLevel * 0.01) *
    (1 + state.lanterns * LANTERN_BONUS) *
    1.5 ** bells *
    (has('fiddlers') ? 1.5 : 1) *
    (state.buffs.fortune ? 7 : 1);
  const rates: Record<string, number> = {};
  let rate = 0;
  for (const b of BUILDINGS) {
    const one = b.makes * 2 ** (state.works[b.id] ?? 0) * village;
    rates[b.id] = one;
    rate += one * (state.buildings[b.id] ?? 0);
  }

  const abilities: AbilityId[] = ['shield'];
  if (levels.sword >= SPIN_LEVEL) abilities.push('spin');
  abilities.push(...state.treasures);

  return {
    levels,
    totalLevel,
    stats,
    perks,
    maxHp: Math.round(hearts * HEART * (1 + stats.hearty)),
    attack:
      power *
      (1 + 0.025 * (levels.sword - 1)) *
      (1 + FITTINGS.edge.per * fittings.edge) *
      (1 + stats.might) *
      (stance === 'bold' ? 1.1 : 1),
    swing: (weapon ? (KIND[weapon.kind].swing as number) : 1.2) / haste,
    guard:
      armour *
      (1 + 0.025 * (levels.guard - 1)) *
      (1 + FITTINGS.padding.per * fittings.padding) *
      (1 + stats.ward) *
      (stance === 'wary' ? 1.2 : 1),
    crit: Math.min(0.75, 0.05 + stats.keen),
    critPower: perks.has('gamble') ? 3 : 2,
    haste,
    walk: (1.7 / ((1 + FITTINGS.soles.per * fittings.soles) * haste)) * (perks.has('stride') ? 0.5 : 1),
    heal: (perks.has('feast') ? 2 : 1) * (has('fare') ? 1.3 : 1),
    abilityPower: has('fireworks') ? 1.35 : 1,
    cooldown: perks.has('hourglass') ? 0.7 : 1,
    bossPower: has('masks') ? 1.3 : 1,
    abilities,
    rate,
    rates,
  };
}
