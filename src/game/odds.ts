import { APPROACH } from './content/spells.ts';
import { BOSS, BOSS_HP, FIELDS, type Field, foeBite, foeHp, foeThreat } from './content/world.ts';
import type { Game } from './game.ts';
import { taken } from './systems/combat.ts';

export const DANGERS = ['Easy', 'Fair', 'Hard', 'Deadly'] as const;

/** How a place would treat the hero right now: seconds a fight takes, and the share of health it costs. */
export function outlook(g: Game, field: number, boss = false): { seconds: number; cost: number; danger: 0 | 1 | 2 | 3 } {
  const { derived: d } = g;
  const { monster } = FIELDS[field] as Field;
  const blow = d.attack * (1 + d.crit * (d.critPower - 1)) * (boss ? 1.4 * d.bossPower : 1.15);
  const seconds = Math.max(d.swing, ((foeHp(field) * (boss ? (BOSS_HP[Math.floor(field / 3)] as number) : monster.hp)) / blow) * d.swing);
  const pace = boss ? BOSS.pace : monster.pace;
  const bite = foeBite(field) * (boss ? BOSS.bite * 1.6 : monster.bite) * taken(foeThreat(field), d.guard);
  // Those who cast have some seconds to themselves before anybody is near, but whoever gets there bites sooner.
  const afar = d.spell !== null;
  const near = Math.max(0, seconds - (afar ? APPROACH + 0.35 : 0));
  const cost = (Math.floor(near / pace + (afar ? 0.7 : 0.3)) * bite) / d.maxHp;
  // A guardian is one long fight with meals in between; a field is many short ones.
  const limits = boss ? [1, 2.2, 4.5] : [0.2, 0.5, 0.95];
  const danger = limits.filter((l) => cost > l).length as 0 | 1 | 2 | 3;
  return { seconds, cost, danger };
}
