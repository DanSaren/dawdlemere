import { BOSS, FIELDS, type Field, foeBite, foeHp, foeThreat } from './content/world.ts';
import type { Game } from './game.ts';
import { taken } from './systems/combat.ts';

export const DANGERS = ['Easy', 'Fair', 'Hard', 'Deadly'] as const;

/** How a place would treat the hero right now: seconds a fight takes, and the share of health it costs. */
export function outlook(g: Game, field: number, boss = false): { seconds: number; cost: number; danger: 0 | 1 | 2 | 3 } {
  const { derived: d } = g;
  const { monster } = FIELDS[field] as Field;
  const seconds = Math.max(
    d.swing,
    ((foeHp(field) * (boss ? BOSS.hp : monster.hp)) / (d.attack * (1 + d.crit * (d.critPower - 1)) * (boss ? 1.7 * d.bossPower : 1))) *
      d.swing,
  );
  const pace = boss ? BOSS.pace : monster.pace;
  const bite = foeBite(field) * (boss ? BOSS.bite * 1.6 : monster.bite) * taken(foeThreat(field), d.guard);
  const cost = (Math.floor(seconds / pace + 0.3) * bite) / d.maxHp;
  // A guardian is one long fight with meals in between; a field is many short ones.
  const limits = boss ? [0.8, 2, 4] : [0.15, 0.4, 0.85];
  const danger = limits.filter((l) => cost > l).length as 0 | 1 | 2 | 3;
  return { seconds, cost, danger };
}
