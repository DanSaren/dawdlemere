/**
 * Plays the game by itself, the way a player with a day job would, and prints
 * when things happen: node tools/balance.ts [hours] [checks per hour] [seed]
 */
import { short, span } from '../src/core/format.ts';
import { FITTING_IDS, KIND, SLOTS } from '../src/game/content/items.ts';
import { FORGE, materialId, TIER_LEVEL } from '../src/game/content/materials.ts';
import { BUILDINGS, FESTIVAL_PERKS } from '../src/game/content/village.ts';
import { FIELDS, foeHp, foeThreat, REGIONS } from '../src/game/content/world.ts';
import { itemWorth } from '../src/game/derive.ts';
import { Game } from '../src/game/game.ts';
import { newState, type Task } from '../src/game/state.ts';
import { openSecret } from '../src/game/systems/finds.ts';
import {
  buildingPrice,
  buyBuilding,
  buyFitting,
  buyPerk,
  buyWork,
  claimQuest,
  holdFestival,
  lanternsWaiting,
  nextFitting,
  nextWork,
} from '../src/game/systems/trade.ts';

const [hours = 72, checks = 6, seed = 1] = process.argv.slice(2).map(Number);
const g = new Game(newState(seed));
const s = g.state;
const log = (text: string): void => console.log(`${span(s.time).padStart(9)}  ${text}`);
const idleWork = { field: 0, wood: 0, mine: 0, fish: 0, smith: 0, cook: 0, dungeon: 0 };

const seen = new Set<string>();
g.on((e) => {
  if (e.type === 'region')
    log(
      `**** ${REGIONS[e.region]?.dungeon.boss.name} falls. Lv ${Object.values(g.derived.levels).join('/')}  ${short(g.derived.rate)}/s  fittings ${FITTING_IDS.map((f) => s.fittings[f]).join('/')}`,
    );
  if (e.type === 'key') log(`key ${e.region + 1}`);
  if (e.type === 'opened') log(`open ${FIELDS[e.field]?.name}`);
  if (e.type === 'item' && e.item.unique && !seen.has(e.item.unique)) log(`storied: ${seen.add(e.item.unique) && e.item.unique}`);
  if (e.type === 'pet') log(`pet: ${e.id}`);
  if (e.type === 'festival') log(`festival +${e.lanterns}`);
});

const stock = (id: string): number => s.bank[id] ?? 0;
const reachable = (skill: 'wood' | 'mine' | 'fish' | 'smith' | 'cook'): number => {
  let best = 0;
  for (let t = 0; t < 5; t++) if (g.regionOpen(t) && g.derived.levels[skill] >= (TIER_LEVEL[t] as number)) best = t;
  return best;
};

function shop(): void {
  while (claimQuest(g)) log(`errand ${s.quest}`);
  for (const slot of SLOTS) {
    const best = s.bag.filter((i) => KIND[i.kind].slot === slot).sort((a, b) => itemWorth(b) - itemWorth(a))[0];
    const worn = s.gear[slot];
    if (best && (!worn || itemWorth(best) > itemWorth(worn))) g.wear(best);
  }
  if (s.bag.length > 20) g.meltDown(s.bag.filter((i) => !i.unique));
  for (const id of FITTING_IDS) while ((nextFitting(g, id)?.gold ?? Infinity) < s.gold * 0.4 && buyFitting(g, id));
  for (let i = 0; i < FIELDS.length; i++) openSecret(g, i);
  for (let round = 0; round < 400; round++) {
    for (const b of BUILDINGS) while (buyWork(g, b.id));
    const best = BUILDINGS.map((b) => ({ id: b.id, pay: buildingPrice(g, b.id) / (g.derived.rates[b.id] as number) })).sort(
      (a, b) => a.pay - b.pay,
    )[0];
    if (!best || !buyBuilding(g, best.id)) break;
  }
  if (lanternsWaiting(g) >= Math.max(10, s.lanterns) && holdFestival(g)) for (const p of FESTIVAL_PERKS) buyPerk(g, p.id);
}

let deaths = 0;
function choose(): Task {
  const top = FIELDS.reduce((t, _, i) => (g.fieldOpen(i) ? i : t), 0);
  const strength = g.derived.guard / foeThreat(top);
  const region = Math.floor(top / 3);
  const bars = reachable('smith');
  const tooHard = s.counts.deaths > deaths + 1;
  deaths = s.counts.deaths;
  const food = stock(materialId('meal', reachable('cook')));
  if (top === 0) return { kind: 'field', field: 0 };
  if (food < 25)
    return stock(materialId('fish', reachable('cook'))) >= 40
      ? { kind: 'job', job: 'cook', tier: reachable('cook') }
      : { kind: 'job', job: 'fish', tier: Math.min(reachable('fish'), reachable('cook')) };
  if (g.dungeonOpen(region) && !s.bosses[region] && strength > 0.7 && !tooHard) return { kind: 'dungeon', region };
  // Materials for the next fitting or improvement.
  const wants = [
    ...FITTING_IDS.map((f) => nextFitting(g, f)),
    ...BUILDINGS.filter((b) => (s.buildings[b.id] ?? 0) >= (nextWork(g, b.id)?.at ?? 1e9)).map((b) => nextWork(g, b.id)),
  ];
  for (const w of wants) {
    if (!w || w.gold > s.gold * 3 + g.derived.rate * 900 || stock(w.material) >= w.count) continue;
    const tier = Number(w.material.slice(-1)) - 1;
    if (w.material.startsWith('log')) {
      const t: Task = { kind: 'job', job: 'wood', tier };
      if (!g.refusal(t)) return t;
      if (g.regionOpen(tier)) return { kind: 'job', job: 'wood', tier: reachable('wood') };
      continue;
    }
    if (g.derived.levels.smith >= (TIER_LEVEL[tier] as number))
      for (const t of [
        { kind: 'job', job: 'smelt', tier },
        stock(materialId('log', tier)) < 20 ? { kind: 'job', job: 'wood', tier } : { kind: 'job', job: 'mine', tier },
      ] as Task[])
        if (!g.refusal(t)) return t;
    if (!g.regionOpen(tier)) continue;
    if (g.derived.levels.smith < (TIER_LEVEL[tier] as number)) {
      for (const t of [
        { kind: 'job', job: 'smelt', tier: bars },
        stock(materialId('log', bars)) < 20
          ? { kind: 'job', job: 'wood', tier: bars }
          : { kind: 'job', job: 'mine', tier: Math.min(bars, reachable('mine')) },
      ] as Task[])
        if (!g.refusal(t)) return t;
    }
    if (g.derived.levels.mine < (TIER_LEVEL[tier] as number)) return { kind: 'job', job: 'mine', tier: reachable('mine') };
    if (g.derived.levels.wood < (TIER_LEVEL[tier] as number)) return { kind: 'job', job: 'wood', tier: reachable('wood') };
  }
  if (stock(materialId('bar', bars)) >= FORGE.bars * 3 && s.time % 7 < 2)
    return { kind: 'forge', item: (['sword', 'shield', 'tunic', 'hood', 'boots'] as const)[Math.floor(s.time % 5)] ?? 'sword', tier: bars };
  let field = top;
  while (field > 0 && (g.derived.guard / foeThreat(field) < 0.55 || (tooHard && field === top))) field--;
  return { kind: 'field', field };
}

let next = 0;
let hour = 0;
while (s.time < hours * 3600) {
  if (s.time >= next) {
    next += s.time < 3600 ? 60 : 3600 / checks;
    shop();
    const task = choose();
    if (JSON.stringify(task) !== JSON.stringify(s.task)) g.setTask(task);
  }
  const { task } = s;
  idleWork[task.kind === 'job' ? (task.job === 'smelt' ? 'smith' : task.job) : task.kind === 'forge' ? 'smith' : task.kind] += 0.1;
  g.tick();
  if (s.time > (hour + 1) * 3600) {
    hour++;
    if (hour <= 6 || hour % 12 === 0) {
      const top = FIELDS.reduce((t, _, i) => (g.fieldOpen(i) ? i : t), 0);
      log(
        `     total ${g.derived.totalLevel} (${Object.values(g.derived.levels).join('/')})  gold ${short(s.gold)} +${short(g.derived.rate)}/s  atk ${short(g.derived.attack)} guard ${(g.derived.guard / foeThreat(top)).toFixed(2)}  hp ${g.derived.maxHp}  field ${top + 1} (${((foeHp(top) * g.derived.swing) / g.derived.attack).toFixed(1)}s)  deaths ${s.counts.deaths}  lanterns ${s.lanterns}`,
      );
    }
  }
}
console.log(
  Object.entries(idleWork)
    .map(([k, v]) => `${k} ${span(v)}`)
    .join('  '),
);
