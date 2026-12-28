import { MAX_LEVEL, type SkillId } from '../content/skills.ts';
import type { Game } from '../game.ts';
import { levelAt } from '../content/skills.ts';

export function earn(g: Game, gold: number): void {
  g.state.gold += gold;
  g.state.earned += gold;
}

export function learn(g: Game, skill: SkillId, amount: number): void {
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

export function store(g: Game, id: string, count: number): void {
  g.state.bank[id] = (g.state.bank[id] ?? 0) + count;
}

export const has = (g: Game, id: string, count: number): boolean => (g.state.bank[id] ?? 0) >= count;

export function take(g: Game, id: string, count: number): boolean {
  if (!has(g, id, count)) return false;
  g.state.bank[id] = (g.state.bank[id] as number) - count;
  return true;
}
