import { chance } from '../../core/rng.ts';
import { KIND, type Kind, type Recipe } from '../content/items.ts';
import {
  HARDNESS,
  JOBS,
  type JobId,
  jobXp,
  type MaterialKind,
  materialId,
  materialName,
  materialOf,
  TOOL_IDS,
  TOOLS,
  type ToolId,
  workXp,
} from '../content/materials.ts';
import { PETS, SKILL_PETS } from '../content/pets.ts';
import type { TalentId } from '../content/skills.ts';
import { levelOf, TIERS } from '../content/tiers.ts';
import type { Game } from '../game.ts';
import type { Task } from '../state.ts';
import { tend } from './farm.ts';
import { befriend } from './finds.ts';
import { has, type Price, pay, practise, store, take } from './growth.ts';
import { forgeOdds, makeItem, rollRarity, stow } from './loot.ts';

type Work = Extract<Task, { kind: 'job' | 'forge' }>;
const toolFor = (job: JobId): ToolId | undefined => TOOL_IDS.find((t) => TOOLS[t].jobs.includes(job));
const SPLIT: Partial<Record<JobId, TalentId>> = { wood: 'splitter', mine: 'prospector', fish: 'netter' };

// ---- The forge

export const recipe = (kind: Kind, tier: number): { id: string; count: number }[] =>
  (Object.entries(KIND[kind].recipe as Recipe) as [MaterialKind, number][]).map(([k, count]) => ({ id: materialId(k, tier), count }));
const pieces = (kind: Kind): number => Object.values(KIND[kind].recipe).reduce((a, b) => a + b, 0);
export const forgeXp = (kind: Kind, tier: number): number => Math.round(workXp(tier) * pieces(kind) * 0.9);

/** Seconds for one piece of work, after skill, tools and swiftness. */
export function workTime(g: Game, task: Task): number {
  if (task.kind !== 'job' && task.kind !== 'forge') return 1;
  const { levels, work } = g.derived;
  const job = task.kind === 'forge' ? 'smelt' : task.job;
  const ahead = Math.max(0, levels[JOBS[job].skill] - levelOf(task.tier));
  const tool = toolFor(job);
  // A tool behind its material is blunt; one ahead of it cuts like butter.
  const edge = tool ? HARDNESS ** (g.state.tools[tool] - task.tier) : 1;
  const base = task.kind === 'forge' ? 4 + pieces(task.item) * 0.8 : JOBS[job].time;
  return base / work / edge / (1 + 0.006 * Math.min(30, ahead));
}
export const isBlunt = (g: Game, job: JobId, tier: number): boolean => {
  const tool = toolFor(job);
  return tool !== undefined && g.state.tools[tool] < tier;
};

export const burnChance = (g: Game, tier: number): number =>
  g.derived.perks.has('chef') ? 0 : Math.max(0, 0.32 - 0.02 * (g.derived.levels.cook - levelOf(tier)));

const needsOf = (task: Work): { id: string; count: number }[] =>
  task.kind === 'forge'
    ? recipe(task.item, task.tier)
    : (JOBS[task.job].needs ?? []).map((n) => ({ id: materialId(n.kind, task.tier), count: n.count }));

/** Names what is missing for a task, or nothing when it can go ahead. */
export function missing(g: Game, task: Task): string | null {
  if (task.kind !== 'job' && task.kind !== 'forge') return null;
  const short = needsOf(task).find((n) => !has(g, n.id, n.count));
  return short ? materialName(short.id, 2) : null;
}

export function work(g: Game, dt: number): void {
  const { state } = g;
  const { act, task } = state;
  if (task.kind !== 'job' && task.kind !== 'forge') return;
  act.left -= dt;
  if (act.left > 0) return;
  if (missing(g, task) === null) finish(g, task);
  if (state.task !== task) return;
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

function finish(g: Game, task: Work): void {
  const { state, derived } = g;
  const { counts } = state;
  for (const need of needsOf(task)) take(g, need.id, need.count);
  if (task.kind === 'forge') {
    const odds = forgeOdds(derived.levels.smith - levelOf(task.tier), derived.talents.has('masterwork'));
    counts.crafted++;
    stow(g, makeItem(g, task.item, task.tier, rollRarity(g, odds)), 'forge');
    practise(g, 'smith', forgeXp(task.item, task.tier), task.tier);
    return;
  }
  const { job, tier } = task;
  const { skill, makes, needs } = JOBS[job];
  if (job === 'tend') {
    tend(g);
    return practise(g, skill, jobXp(job, tier), tier);
  }
  const made = materialId(makes, tier);
  if (job === 'cook' && chance(state, burnChance(g, tier))) {
    g.emit({ type: 'burnt', id: made });
    return practise(g, skill, jobXp(job, tier) * 0.3, tier);
  }
  let twice = 0;
  if (!needs) twice = derived.double + (SPLIT[job] && derived.talents.has(SPLIT[job]) ? 1 / 6 : 0);
  else if (job === 'cook') twice = (derived.gifts.bakery ?? 0) + (derived.talents.has('leftovers') ? 0.2 : 0);
  const count = chance(state, twice) ? 2 : 1;
  store(g, made, count);
  if (!needs) counts.gathered += count;
  if (job === 'cook') counts.cooked += count;
  if (job === 'brew') counts.brewed += count;
  g.emit({ type: 'made', id: made, count, skill });
  practise(g, skill, jobXp(job, tier), tier);
  const pet = SKILL_PETS[job];
  if (pet && chance(state, (1 + derived.stats.luck) / (PETS[pet]?.odds ?? 1e9))) befriend(g, pet);
}

// ---- Better tools

export interface ToolOrder extends Price {
  readonly tier: number;
  readonly level: number;
}
export function nextTool(g: Game, id: ToolId): ToolOrder | null {
  const tier = g.state.tools[id] + 1;
  if (tier >= TIERS) return null;
  const count = 6 + tier * 2;
  return {
    tier,
    level: levelOf(tier),
    gold: Math.round(35 * 1.9 ** tier),
    goods: [
      { id: materialId('bar', tier), count },
      { id: materialId('log', tier), count },
    ],
  };
}
export function buyTool(g: Game, id: ToolId): boolean {
  const order = nextTool(g, id);
  if (!order || g.derived.levels.smith < order.level || !pay(g, order)) return false;
  g.state.tools[id] = order.tier;
  practise(g, 'smith', workXp(order.tier) * 10, order.tier);
  g.emit({ type: 'tool', id, tier: order.tier });
  return true;
}
export { materialOf };
