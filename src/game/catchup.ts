import { SKILL_IDS, type SkillId } from './content/skills.ts';
import { type Game, TICK } from './game.ts';

/** What happened while nobody was looking. */
export interface Report {
  seconds: number;
  gold: number;
  kills: number;
  deaths: number;
  levels: Partial<Record<SkillId, [from: number, to: number]>>;
  materials: Record<string, number>;
  items: number;
  notable: string[];
}

export const offlineLimit = (g: Game): number => (g.state.perks.includes('wicks') ? 24 : 12) * 3600;

/**
 * Plays the missing time for real, only without anyone watching. There is no
 * second set of rules for being away, so nothing can disagree with live play.
 */
export function catchUp(g: Game, seconds: number, slice?: (done: number) => void): Report {
  const { state } = g;
  const time = Math.min(seconds, offlineLimit(g));
  const before = {
    earned: state.earned,
    kills: state.counts.kills,
    deaths: state.counts.deaths,
    levels: { ...g.derived.levels },
    bank: { ...state.bank },
  };
  const report: Report = { seconds: time, gold: 0, kills: 0, deaths: 0, levels: {}, materials: {}, items: 0, notable: [] };
  const off = g.on((e) => {
    if (e.type === 'item' && !e.melted) report.items++;
    if (e.type === 'item' && e.item.unique) report.notable.push(`unique:${e.item.unique}`);
    if (e.type === 'curio' && e.more) report.notable.push(`curio:${e.field}`);
    if (e.type === 'pet') report.notable.push(`pet:${e.id}`);
    if (e.type === 'key') report.notable.push(`key:${e.region}`);
    if (e.type === 'opened') report.notable.push(`field:${e.field}`);
    if (e.type === 'region') report.notable.push(`region:${e.region}`);
  });
  g.watched = false;
  const steps = Math.floor(time / TICK);
  for (let i = 0; i < steps; i++) {
    g.tick();
    if (slice && i % 20000 === 0) slice(i / steps);
  }
  g.watched = true;
  off();
  report.gold = state.earned - before.earned;
  report.kills = state.counts.kills - before.kills;
  report.deaths = state.counts.deaths - before.deaths;
  for (const id of SKILL_IDS) if (g.derived.levels[id] > before.levels[id]) report.levels[id] = [before.levels[id], g.derived.levels[id]];
  for (const [id, count] of Object.entries(state.bank)) {
    const change = count - (before.bank[id] ?? 0);
    if (change) report.materials[id] = change;
  }
  return report;
}
