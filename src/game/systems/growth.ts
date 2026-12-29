import { levelAt, MAX_LEVEL, type SkillId } from '../content/skills.ts';
import { lesson, lessonOf, levelOf, levelOfField, TIERS } from '../content/tiers.ts';
import { FIELDS } from '../content/world.ts';
import type { Game } from '../game.ts';

/** With the right hat, easy work stays interesting for this many levels longer. */
const CURIOUS = 10;
/** Foes are a little below the hero who can beat them all day, so they get some slack. */
const FOE_SLACK = 4;

export function earn(g: Game, gold: number): void {
  g.state.gold += gold;
  g.state.earned += gold;
}

export function learn(g: Game, skill: SkillId, amount: number): void {
  if (amount <= 0) return;
  const { state, derived } = g;
  const before = derived.levels[skill];
  state.xp[skill] += amount * (1 + derived.stats.wisdom);
  if (before >= MAX_LEVEL) return;
  const after = levelAt(state.xp[skill]);
  if (after === before) return;
  const oldMax = derived.maxHp;
  g.changed();
  state.hp += Math.max(0, g.derived.maxHp - oldMax);
  g.emit({ type: 'level', skill, level: after });
}

/** The share of experience a skill still gets out of work of a tier. */
export function interest(g: Game, skill: SkillId, tier: number): number {
  if (tier >= TIERS - 1) return 1;
  const { levels, perks } = g.derived;
  return perks.has('scholar') ? lesson(levels[skill] - levelOf(tier) - CURIOUS) : lessonOf(tier, levels[skill]);
}
/** The same for a fight in a field. */
export function foeInterest(g: Game, skill: SkillId, field: number): number {
  if (field >= FIELDS.length - 1) return 1;
  const slack = FOE_SLACK + (g.derived.perks.has('scholar') ? CURIOUS : 0);
  return lesson(g.derived.levels[skill] - levelOfField(field) - slack);
}

/** Experience from work of a tier: full while it is a challenge, none once it is beneath you. */
export function practise(g: Game, skill: SkillId, amount: number, tier: number): void {
  learn(g, skill, amount * interest(g, skill, tier));
}

export const stock = (g: Game, id: string): number => g.state.bank[id] ?? 0;
export function store(g: Game, id: string, count: number): void {
  const none = !g.state.bank[id];
  g.state.bank[id] = (g.state.bank[id] ?? 0) + count;
  // The first rune of a kind puts a spell back into the staff.
  if (none && count > 0 && g.derived.spell !== null && id.startsWith('rune')) g.changed();
}

export const has = (g: Game, id: string, count: number): boolean => (g.state.bank[id] ?? 0) >= count;

export function take(g: Game, id: string, count: number): boolean {
  if (!has(g, id, count)) return false;
  g.state.bank[id] = (g.state.bank[id] as number) - count;
  return true;
}

export interface Price {
  readonly gold: number;
  readonly goods: readonly { readonly id: string; readonly count: number }[];
}
export const canPay = (g: Game, { gold, goods }: Price): boolean => g.state.gold >= gold && goods.every((x) => has(g, x.id, x.count));
/** All of it or nothing. */
export function pay(g: Game, price: Price): boolean {
  if (!canPay(g, price)) return false;
  g.state.gold -= price.gold;
  for (const { id, count } of price.goods) take(g, id, count);
  return true;
}
