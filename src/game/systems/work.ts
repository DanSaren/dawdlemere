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
import type { TalentId } from '../content/talents.ts';
import { levelOf, regionOfTier, TIERS } from '../content/tiers.ts';
import { foeGold } from '../content/world.ts';
import type { Game } from '../game.ts';
import type { Task } from '../state.ts';
import { tend } from './farm.ts';
import { befriend } from './finds.ts';
import { earn, has, type Price, pay, practise, store, take } from './growth.ts';
import { dropMap, findTrinket, forgeOdds, lootChest, makeItem, rollRarity, stow } from './loot.ts';

/** Seconds a good vein lasts. */
const VEIN = 30;

type Work = Extract<Task, { kind: 'job' | 'forge' }>;
const toolFor = (job: JobId): ToolId | undefined => TOOL_IDS.find((t) => TOOLS[t].jobs.includes(job));
const SPLIT: Partial<Record<JobId, TalentId>> = { wood: 'splitter', mine: 'prospector', fish: 'netter', rune: 'stones', smelt: 'bellows' };
/** What makes every single piece come with another. */
const ALWAYS: Partial<Record<JobId, TalentId>> = { wood: 'twotrees', mine: 'deepest', fish: 'shoal', cook: 'ladle' };

// ---- The forge

export const recipe = (kind: Kind, tier: number): { id: string; count: number }[] =>
  (Object.entries(KIND[kind].recipe as Recipe) as [MaterialKind, number][]).map(([k, count]) => ({ id: materialId(k, tier), count }));
const pieces = (kind: Kind): number => Object.values(KIND[kind].recipe).reduce((a, b) => a + b, 0);
export const forgeXp = (kind: Kind, tier: number): number => Math.round(workXp(tier) * pieces(kind) * 0.9);

/** Seconds for one piece of work, after skill, tools and swiftness. */
export function workTime(g: Game, task: Task): number {
  if (task.kind !== 'job' && task.kind !== 'forge') return 1;
  const { levels, work, talents } = g.derived;
  const { act } = g.state;
  const job = task.kind === 'forge' ? 'smelt' : task.job;
  const ahead = Math.max(0, levels[JOBS[job].skill] - levelOf(task.tier));
  const tool = toolFor(job);
  // A tool behind its material is blunt; one ahead of it cuts like butter.
  const edge = tool ? HARDNESS ** (g.state.tools[tool] - task.tier) : 1;
  const base = task.kind === 'forge' ? 4 + pieces(task.item) * 0.8 : JOBS[job].time;
  const knack =
    (job === 'fish' && talents.has('patience') ? 1 + 0.01 * Math.min(25, act.row) : 1) *
    (job === 'cook' && talents.has('twopans') ? 1.5 : 1) *
    (job === 'mine' && act.vein > 0 ? 2 : 1);
  return base / work / edge / knack / (1 + 0.006 * Math.min(30, ahead));
}
export const isBlunt = (g: Game, job: JobId, tier: number): boolean => {
  const tool = toolFor(job);
  return tool !== undefined && g.state.tools[tool] < tier;
};

export const burnChance = (g: Game, tier: number): number =>
  g.derived.perks.has('chef')
    ? 0
    : Math.max(0, 0.32 - 0.02 * (g.derived.levels.cook - levelOf(tier))) * (g.derived.talents.has('watched') ? 0.5 : 1);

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
  const { talents } = derived;
  const lucky = (id: TalentId, odds: number): boolean => talents.has(id) && chance(state, odds);
  const kept = task.kind === 'forge' && lucky('measure', 1 / 4);
  for (const { id, count } of kept ? [] : needsOf(task)) {
    const { kind } = materialOf(id);
    const less =
      (task.kind === 'job' && task.job === 'smelt' && (kind === 'log' ? lucky('shavings', 1 / 4) : lucky('clean', 1 / 5))) ||
      (task.kind === 'job' && task.job === 'brew' && kind === 'rune' && lucky('hint', 1 / 3));
    take(g, id, count - (less ? 1 : 0));
  }
  if (task.kind === 'forge') {
    const odds = forgeOdds(derived.levels.smith - levelOf(task.tier), talents);
    counts.crafted++;
    stow(g, makeItem(g, task.item, task.tier, rollRarity(g, odds), talents.has('woven') ? 1 / 3 : 0), 'forge');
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
  if (!needs) twice = derived.double;
  if (SPLIT[job] && talents.has(SPLIT[job])) twice += 1 / 6;
  if (job === 'cook') twice = (derived.gifts.bakery ?? 0) + (talents.has('leftovers') ? 0.2 : 0);
  if (job === 'brew' && talents.has('batch')) twice = 0.2;
  let count = (chance(state, twice) ? 2 : 1) + (ALWAYS[job] && talents.has(ALWAYS[job]) ? 1 : 0);
  if (job === 'wood' && lucky('oldgrowth', 1 / 50)) {
    count += 10;
    g.emit({ type: 'boon', id: 'oldgrowth', gold: 0 });
  }
  state.act.row++;
  store(g, made, count);
  if (!needs) counts.gathered += count;
  if (job === 'cook') counts.cooked += count;
  if (job === 'brew') counts.brewed += count;
  g.emit({ type: 'made', id: made, count, skill });
  practise(g, skill, jobXp(job, tier), tier);
  windfall(g, job, tier, lucky);
  const pet = SKILL_PETS[job];
  if (pet && chance(state, (1 + derived.stats.luck) / (PETS[pet]?.odds ?? 1e9))) befriend(g, pet);
}

/** What turns up in the woods, under ground and by the water besides what one came for. */
function windfall(g: Game, job: JobId, tier: number, lucky: (id: TalentId, odds: number) => boolean): void {
  const boon = (id: TalentId, gold = 0): void => g.emit({ type: 'boon', id, gold });
  if (job === 'wood' && lucky('nest', 1 / 90)) {
    boon('nest');
    findTrinket(g, regionOfTier(tier));
  }
  if (job === 'mine') {
    if (lucky('glitter', 1 / 40)) {
      const gold = foeGold(regionOfTier(tier) * 3 + (tier % 2) * 2) * 5;
      earn(g, gold);
      boon('glitter', gold);
    }
    if (lucky('geode', 1 / 60)) {
      store(g, materialId('rune', tier), 5);
      boon('geode');
    }
    if (lucky('pure', 1 / 10)) store(g, materialId('bar', tier), 1);
    if (g.state.act.vein <= 0 && lucky('vein', 1 / 110)) {
      g.state.act.vein = VEIN;
      boon('vein');
    }
  }
  if (job === 'fish') {
    if (lucky('shorelunch', 1 / 8)) store(g, materialId('meal', tier), 1);
    if (lucky('sunken', 1 / 300)) {
      boon('sunken');
      lootChest(g, tier, 'chest');
    }
    if (g.derived.talents.has('post')) dropMap(g, 1 / 250);
  }
}

// ---- Better tools

export interface ToolOrder extends Price {
  readonly tier: number;
  readonly level: number;
}
export function nextTool(g: Game, id: ToolId): ToolOrder | null {
  const tier = g.state.tools[id] + 1;
  if (tier >= TIERS) return null;
  const count = (6 + tier * 2) * (g.derived.talents.has('toolmaker') ? 0.5 : 1);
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
