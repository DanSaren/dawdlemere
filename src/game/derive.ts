import { type AbilityId, ART_LEVEL, ARTS } from './content/abilities.ts';
import { ENCHANTS } from './content/enchants.ts';
import {
  type Item,
  KIND,
  type PerkId,
  RARITY_POWER,
  SLOTS,
  STAT_IDS,
  type StatId,
  type Stats,
  TIER_STEP,
  UNIQUES,
  type Unique,
} from './content/items.ts';
import { materialId } from './content/materials.ts';
import { POTIONS, type Potion, potionPower } from './content/potions.ts';
import { SECRET_WISDOM } from './content/secrets.ts';
import { levelAt, SKILL_IDS, type SkillId } from './content/skills.ts';
import { SPARK, spellStrength } from './content/spells.ts';
import { TALENT_IDS, TALENTS, type TalentId } from './content/talents.ts';
import { levelOf } from './content/tiers.ts';
import { BUILDINGS, LANTERN_BONUS, patchesOpen, SUPPLIED } from './content/village.ts';
import { CURIO_STARS, FIELDS } from './content/world.ts';
import type { State } from './state.ts';

/** Everything that follows from the state but is not stored in it. Worked out again only when something changes. */
export interface Derived {
  readonly levels: Readonly<Record<SkillId, number>>;
  readonly totalLevel: number;
  readonly talents: ReadonlySet<TalentId>;
  readonly stats: Readonly<Stats>;
  readonly perks: ReadonlySet<PerkId>;
  readonly maxHp: number;
  readonly attack: number;
  readonly swing: number;
  readonly guard: number;
  readonly crit: number;
  readonly critPower: number;
  readonly haste: number;
  /** Speed of all work. */
  readonly work: number;
  readonly walk: number;
  readonly heal: number;
  /** Health that comes back by itself, as a share of all of it, each second. */
  readonly regrow: number;
  readonly abilityPower: number;
  /** What magic does, metal and all, compared with a beginner in linen. */
  readonly spellPower: number;
  /** What metal leaves of it. */
  readonly unmetalled: number;
  /** The spell a staff in hand casts now, by tier; -1 for a spark, null without a staff. */
  readonly spell: number | null;
  readonly cooldown: number;
  /** Damage to guardians and elites. */
  readonly bossPower: number;
  readonly abilities: readonly AbilityId[];
  /** How much more often than usual elites turn up. */
  readonly scent: number;
  /** Chance that something gathered comes with another. */
  readonly double: number;
  /** How fast crops grow. */
  readonly growth: number;
  readonly flasks: number;
  readonly patches: number;
  readonly bells: number;
  /** Secrets found out so far. */
  readonly secrets: number;
  /** Gold per second from the village, all of it and one level of each building. */
  readonly rate: number;
  readonly rates: Readonly<Record<string, number>>;
  /** What each building does for the hero right now. */
  readonly gifts: Readonly<Record<string, number>>;
}

export const HEART = 10;
const scale = (tier: number): number => TIER_STEP ** tier;

export const itemPower = (i: Item): number => 5 * scale(i.tier) * RARITY_POWER[i.rarity] * (KIND[i.kind].power ?? 0);
export const itemGuard = (i: Item): number => 6 * scale(i.tier) * RARITY_POWER[i.rarity] * (KIND[i.kind].guard ?? 0);

/** The level a piece asks for, and in which skill. Rings and amulets ask nothing. */
export function itemNeeds(i: Pick<Item, 'kind' | 'tier'>): { skill: SkillId; level: number } | null {
  const skill = KIND[i.kind].needs;
  return skill && i.tier > 0 ? { skill, level: levelOf(i.tier) } : null;
}
export function canWear(levels: Derived['levels'], i: Pick<Item, 'kind' | 'tier'>): boolean {
  const needs = itemNeeds(i);
  return !needs || levels[needs.skill] >= needs.level;
}

const WORTH: Stats = {
  might: 1,
  ward: 0.8,
  keen: 1.1,
  swift: 1.3,
  arcane: 0.35,
  luck: 0.35,
  greed: 0.1,
  wisdom: 0.8,
  hearty: 0.8,
  craft: 0.4,
};
/** One number to compare two pieces for the same slot. Somebody who casts wants cloth and Arcana, and no metal. */
export function itemWorth(i: Item, mage = false): number {
  const { swing, slot, innate, metal } = KIND[i.kind];
  const plain = scale(i.tier) * RARITY_POWER[i.rarity];
  let extra = i.unique ? 0.25 : 0;
  for (const id of STAT_IDS) extra += ((i.stats[id] ?? 0) + (innate?.[id] ?? 0)) * (mage && id === 'arcane' ? 1 : WORTH[id]);
  if (i.enchant) extra += 0.03 * i.enchant.rank;
  if (slot === 'ring' || slot === 'amulet') return extra * (1 + i.tier * 0.05) + 0.001;
  const base = slot === 'weapon' ? itemPower(i) / (swing as number) : itemGuard(i) * (mage && metal ? 0.35 : 1);
  // Bonuses on a glove matter as much as those on a plate, so they weigh against the tier, not the glove.
  return slot === 'weapon' || slot === 'body' ? base * (1 + extra) : base + plain * extra;
}

export const curioStars = (count: number): number => CURIO_STARS.filter((n) => count >= n).length;

function gatherStats(state: State, brewed: (tier: number) => number, gifts: Record<string, number>, talents: ReadonlySet<TalentId>): Stats {
  const stats = Object.fromEntries(STAT_IDS.map((id) => [id, 0])) as Stats;
  for (const slot of SLOTS) {
    const item = state.gear[slot];
    if (!item) continue;
    const { innate } = KIND[item.kind];
    for (const id of STAT_IDS) stats[id] += (item.stats[id] ?? 0) + (innate?.[id] ?? 0);
    const enchant = item.enchant && ENCHANTS[item.enchant.id];
    if (enchant?.stat) stats[enchant.stat] += enchant.per * (item.enchant?.rank ?? 0);
  }
  FIELDS.forEach((field, i) => {
    const { stat, per } = field.monster.curio;
    stats[stat] += per * curioStars(state.curios[i] ?? 0);
  });
  for (const { tier } of state.flasks) {
    const { stat } = POTIONS[tier] as Potion;
    if (stat) stats[stat] += brewed(tier);
  }
  for (const id of talents) {
    const { gives } = TALENTS[id];
    for (const stat in gives) stats[stat as StatId] += gives[stat as StatId] ?? 0;
  }
  const wish = (id: string): boolean => state.wishes.includes(id);
  if (wish('shoes')) stats.swift += 0.06;
  if (wish('wishes')) stats.luck += 0.2;
  if (wish('table')) stats.wisdom += 0.12;
  if (state.buffs.festival) stats.wisdom += 0.2;
  if (state.buffs.fed) stats.might += 0.1;
  stats.luck += state.pets.length * 0.03 + (gifts.observatory ?? 0);
  stats.hearty += gifts.henhouse ?? 0;
  stats.might += gifts.foundry ?? 0;
  stats.wisdom += (gifts.clockmaker ?? 0) + (state.spots.length + state.songs.length + state.deeds.length) * SECRET_WISDOM;
  return stats;
}

/** Whether there is something to cast a spell with: a rune in the bank, or what is left of one. */
export const loaded = ({ bank, charge }: State, tier: number): boolean =>
  (bank[materialId('rune', tier)] ?? 0) > 0 || (charge.tier === tier && charge.left > 0);
export const isMage = ({ gear }: Pick<State, 'gear'>): boolean => gear.weapon?.kind === 'staff';
/** The spell that was asked for, or the best below it that there are runes for. */
function castable(state: State): number | null {
  const { weapon } = state.gear;
  if (weapon?.kind !== 'staff') return null;
  for (let t = Math.min(weapon.tier, state.spell ?? weapon.tier); t >= 0; t--) if (loaded(state, t)) return t;
  return SPARK;
}

export function derive(state: State): Derived {
  const levels = Object.fromEntries(SKILL_IDS.map((id) => [id, levelAt(state.xp[id])])) as Record<SkillId, number>;
  const totalLevel = SKILL_IDS.reduce((sum, id) => sum + levels[id], 0);
  const talents = new Set(TALENT_IDS.filter((id) => levels[TALENTS[id].skill] >= TALENTS[id].level));
  const has = (id: TalentId): boolean => talents.has(id);
  const bells = state.bosses.filter((n) => n > 0).length;
  const wish = (id: string): boolean => state.wishes.includes(id);

  const village = (1 + state.lanterns * LANTERN_BONUS) * 1.1 ** bells * (wish('fiddlers') ? 1.5 : 1) * (state.buffs.fortune ? 3 : 1);
  const rates: Record<string, number> = {};
  const gifts: Record<string, number> = {};
  let rate = 0;
  for (const b of BUILDINGS) {
    const level = state.buildings[b.id] ?? 0;
    const fed = (state.supply[b.id] ?? 0) > 0;
    const one = (b.makes / 60) * (fed ? SUPPLIED.gold : 1) * village;
    rates[b.id] = one;
    rate += one * level;
    gifts[b.id] = b.gift.per * level * (fed ? SUPPLIED.gift : 1);
  }

  const brewed = (tier: number): number => potionPower(tier, levels.brew, talents.has('strong'));
  const stats = gatherStats(state, brewed, gifts, talents);
  const perks = new Set<PerkId>();
  for (const slot of SLOTS) {
    const unique = state.gear[slot]?.unique;
    if (unique) perks.add((UNIQUES[unique] as Unique).perk);
  }
  const drunk = (does: Potion['does']): number =>
    state.flasks.reduce((sum, f) => (POTIONS[f.tier]?.does === does ? sum + brewed(f.tier) : sum), 0);

  const { stance, gear } = state;
  const hearts =
    3 + Math.floor(levels.health / 8) + bells + Math.floor(state.pieces / 4) + (has('onemore') ? 1 : 0) + (has('threehearts') ? 3 : 0);
  const { weapon } = gear;
  const power = weapon ? itemPower(weapon) : 3;
  const armour = SLOTS.reduce((sum, slot) => sum + (gear[slot] ? itemGuard(gear[slot] as Item) : 0), 1.5);
  const haste = Math.max(0.5, 1 + stats.swift) * (state.buffs.hurry ? 1.6 : 1);
  const spell = castable(state);
  const unmetalled = 1 - SLOTS.reduce((sum, slot) => sum + (gear[slot] ? (KIND[(gear[slot] as Item).kind].metal ?? 0) : 0), 0);
  const trained = spell === null ? levels.attack : levels.magic;
  const magic = spell === null ? 1 : spellStrength(spell, weapon?.tier ?? 0) * (1 + stats.arcane) * unmetalled;

  // The arts of whatever is in hand, as far as one has got with it, and the treasures.
  const abilities: AbilityId[] = [...ARTS.filter((id) => trained >= ART_LEVEL[id]), ...state.treasures];

  return {
    levels,
    totalLevel,
    talents,
    stats,
    perks,
    maxHp: Math.round(hearts * HEART * (1 + stats.hearty)),
    attack: power * magic * (1 + 0.02 * (trained - 1)) * (1 + stats.might) * (stance === 'bold' ? 1.1 : 1),
    swing: (weapon ? (KIND[weapon.kind].swing as number) : 1.4) / haste / (has('flurry') ? 1.1 : 1),
    guard: armour * (1 + 0.02 * (levels.defence - 1)) * (1 + stats.ward) * (stance === 'wary' ? 1.2 : 1),
    crit: Math.min(0.75, 0.05 + stats.keen),
    critPower: (perks.has('gamble') ? 3 : 2) * (weapon?.kind === 'axe' ? 1.5 : 1),
    haste,
    work:
      haste * (1 + stats.craft + drunk('work') + (gifts.windmill ?? 0)) * (perks.has('errand') ? 1.15 : 1) * (state.buffs.reel ? 1.25 : 1),
    walk: (2 / haste) * (perks.has('stride') ? 0.5 : 1) * (has('shortcut') ? 2 / 3 : 1),
    heal: (perks.has('feast') ? 2 : 1) * (wish('fare') ? 1.3 : 1) * (1 + (gifts.beehive ?? 0)) * (has('salt') ? 1.15 : 1),
    regrow: 0.004 * (1 + 0.01 * levels.health) * (1 + drunk('regrow')),
    abilityPower: wish('fireworks') ? 1.35 : 1,
    spellPower: (1 + stats.arcane) * (1 + 0.01 * levels.magic) * unmetalled,
    unmetalled,
    spell,
    cooldown: (perks.has('hourglass') ? 0.7 : 1) * (1 - Math.min(0.4, drunk('ready'))),
    bossPower: (wish('masks') ? 1.3 : 1) * (perks.has('giant') ? 1.25 : 1) * (weapon?.kind === 'spear' ? 1.15 : 1),
    abilities,
    scent:
      (1 + 0.01 * levels.hunt) * (1 + (gifts.alehouse ?? 0) + drunk('scent')) * (perks.has('scent') ? 1.5 : 1) * (has('biggame') ? 1.5 : 1),
    double: 0.04 + stats.luck * 0.12 + (gifts.fishmonger ?? 0) + (perks.has('plenty') ? 1 / 6 : 0),
    growth: (1 + (gifts.plot ?? 0)) * (perks.has('garden') ? 1.33 : 1) * (has('early') ? 1.15 : 1) * (has('evergreen') ? 2 : 1),
    flasks: 1 + (['secondflask', 'thirdflask', 'fourthflask'] as const).filter(has).length,
    patches: patchesOpen(state.buildings.plot ?? 0),
    bells,
    secrets: state.spots.length + state.songs.length + state.deeds.length,
    rate,
    rates,
    gifts,
  };
}
