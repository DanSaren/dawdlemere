import { chance } from '../../core/rng.ts';
import type { FittingId } from '../content/items.ts';
import { FITTINGS } from '../content/items.ts';
import { FORGE, JOBS, type JobId, materialId, materialName, TIER_LEVEL } from '../content/materials.ts';
import { PETS, SKILL_PETS } from '../content/pets.ts';
import type { Game } from '../game.ts';
import type { Task } from '../state.ts';
import { befriend } from './finds.ts';
import { has, learn, store, take } from './growth.ts';
import { forgeOdds, makeItem, rollRarity, stow } from './loot.ts';

const TOOL: Partial<Record<JobId, FittingId>> = { wood: 'axe', mine: 'pick', fish: 'rod' };

/** Seconds for one piece of work, after skill, tools and swiftness. */
export function workTime(g: Game, task: Task): number {
  const { levels, haste } = g.derived;
  if (task.kind === 'forge') return FORGE.time / haste / (1 + 0.01 * (levels.smith - 1));
  if (task.kind !== 'job') return 1;
  const job = JOBS[task.job];
  const ahead = Math.max(0, levels[job.skill] - (TIER_LEVEL[task.tier] as number));
  const tool = TOOL[task.job];
  const kit = tool ? 1 + FITTINGS[tool].per * g.state.fittings[tool] : 1;
  return job.time / haste / kit / (1 + 0.012 * ahead);
}

export const burnChance = (level: number, tier: number): number => Math.max(0, 0.3 - 0.02 * (level - (TIER_LEVEL[tier] as number)));

/** Names what is missing for a task, or nothing when it can go ahead. */
export function missing(g: Game, task: Task): string | null {
  if (task.kind === 'forge') return has(g, materialId('bar', task.tier), FORGE.bars) ? null : materialName(materialId('bar', task.tier));
  if (task.kind !== 'job') return null;
  const short = JOBS[task.job].needs?.find((n) => !has(g, materialId(n.kind, task.tier), n.count));
  return short ? materialName(materialId(short.kind, task.tier)) : null;
}

export function work(g: Game, dt: number): void {
  const { state } = g;
  const { act, task } = state;
  act.left -= dt;
  if (act.left > 0) return;
  if (missing(g, task) === null) finish(g, task);
  const gone = missing(g, task);
  if (gone !== null) {
    g.emit({ type: 'ranout', what: gone });
    g.setTask(state.last);
    return;
  }
  act.total = workTime(g, task);
  act.left += act.total;
  g.emit({ type: 'work' });
}

function finish(g: Game, task: Task): void {
  const { state, derived } = g;
  if (task.kind === 'forge') {
    take(g, materialId('bar', task.tier), FORGE.bars);
    const ahead = derived.levels.smith - (TIER_LEVEL[task.tier] as number);
    const level = task.tier * 3 + (ahead >= 8 ? 3 : 2);
    state.counts.crafted++;
    stow(g, makeItem(g, task.item, level, rollRarity(g, forgeOdds(ahead))), 'forge');
    learn(g, 'smith', FORGE.xp[task.tier] as number);
    return;
  }
  if (task.kind !== 'job') return;
  const job = JOBS[task.job];
  for (const need of job.needs ?? []) take(g, materialId(need.kind, task.tier), need.count);
  const made = materialId(job.makes, task.tier);
  if (task.job === 'cook') {
    if (chance(state, burnChance(derived.levels.cook, task.tier))) {
      g.emit({ type: 'burnt', id: made });
      return learn(g, 'cook', (job.xp[task.tier] as number) * 0.3);
    }
    state.counts.cooked++;
  }
  const gathering = !job.needs;
  // A lucky find now and then: a second log, a double vein.
  const count = gathering && chance(state, 0.05 + derived.stats.luck * 0.25) ? 2 : 1;
  store(g, made, count);
  if (gathering) state.counts.gathered += count;
  g.emit({ type: 'made', id: made, count, skill: job.skill });
  learn(g, job.skill, job.xp[task.tier] as number);
  const pet = SKILL_PETS[task.job];
  if (pet && chance(state, (1 + derived.stats.luck) / (PETS[pet]?.odds ?? 1e9))) befriend(g, pet);
}
