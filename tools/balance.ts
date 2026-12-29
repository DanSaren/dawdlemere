/**
 * Plays the game by itself, the way a player with other things to do would,
 * and prints when things happen: node tools/balance.ts [hours] [checks per hour] [seed] [mage]
 * Hours are hours of the game running, since nothing happens while it is closed.
 */
import { short, span } from '../src/core/format.ts';
import { ENCHANTS, rankAt } from '../src/game/content/enchants.ts';
import { type Item, KIND, type Kind, SLOTS } from '../src/game/content/items.ts';
import { JOBS, type JobId, materialId, materialOf, TOOL_IDS } from '../src/game/content/materials.ts';
import { SPOTS } from '../src/game/content/secrets.ts';
import { SKILL_IDS } from '../src/game/content/skills.ts';
import { levelOf, regionOfTier, TIERS, tierOfField } from '../src/game/content/tiers.ts';
import { BUILDINGS, WISHES } from '../src/game/content/village.ts';
import { FIELDS, foeThreat, REGIONS } from '../src/game/content/world.ts';
import { canWear, isMage, itemWorth } from '../src/game/derive.ts';
import { Game } from '../src/game/game.ts';
import { outlook } from '../src/game/odds.ts';
import { newState, type Task } from '../src/game/state.ts';
import { plant } from '../src/game/systems/farm.ts';
import { openSpot } from '../src/game/systems/finds.ts';
import { interest, type Price, stock } from '../src/game/systems/growth.ts';
import { bestInBag, sellTrinkets } from '../src/game/systems/loot.ts';
import { enchant, enchantsFor } from '../src/game/systems/magic.ts';
import { build, buyWish, claimQuest, festivalPrice, holdFestival, nextLevel } from '../src/game/systems/trade.ts';
import { buyTool, nextTool, recipe } from '../src/game/systems/work.ts';

const [hours = 60, checks = 8, seed = 1] = process.argv.slice(2).map(Number);
/** Casts instead of swinging, as soon as there is a staff. */
const mage = process.argv[5] === 'mage';
const g = new Game(newState(seed));
const s = g.state;
const log = (text: string): void => console.log(`${span(s.time).padStart(9)}  ${text}`);
const spent: Record<string, number> = {};

g.on((e) => {
  const levels = (): string => SKILL_IDS.map((id) => `${id} ${g.derived.levels[id]}`).join(', ');
  if (e.type === 'region') log(`**** ${REGIONS[e.region]?.dungeon.boss.name} falls. ${levels()}`);
  if (e.type === 'key') log(`key ${e.region + 1}`);
  if (e.type === 'opened') log(`open ${FIELDS[e.field]?.name} (${g.derived.levels.attack}/${g.derived.levels.defence})`);
  if (e.type === 'item' && e.item.unique) log(`legendary: ${e.item.unique}`);
  if (e.type === 'pet') log(`pet: ${e.id}`);
  if (e.type === 'festival') log(`festival +${e.lanterns}`);
  if (e.type === 'item' && e.from === 'forge')
    forged.set(`${e.item.kind}/${e.item.tier}`, (forged.get(`${e.item.kind}/${e.item.tier}`) ?? 0) + 1);
});
const forged = new Map<string, number>();

const { levels } = { levels: () => g.derived.levels };
const reach = (skill: keyof ReturnType<typeof levels>): number => {
  let best = 0;
  for (let t = 0; t < TIERS; t++) if (g.regionOpen(regionOfTier(t)) && levels()[skill] >= levelOf(t)) best = t;
  return best;
};

/** What to do to lay hands on some of a material, and how to become able to. */
function toGet(id: string, count: number, depth = 0): Task | null {
  if (stock(g, id) >= count || depth > 5) return null;
  const { kind, tier } = materialOf(id);
  if (!g.regionOpen(regionOfTier(tier))) return null;
  if (kind === 'hide') {
    const field = FIELDS.findIndex((_, i) => tierOfField(i) === tier);
    return g.fieldOpen(field) ? { kind: 'field', field } : null;
  }
  if (kind === 'crop') return null;
  const job = (Object.keys(JOBS) as JobId[]).find((j) => JOBS[j].makes === kind) as JobId;
  const { skill, needs } = JOBS[job];
  // Train on the best there is until the level is right.
  const at = Math.min(tier, reach(skill));
  if (at < tier && interest(g, skill, at) === 0) return null;
  const batch = at < tier ? 30 : Math.max(1, count - stock(g, id));
  for (const n of needs ?? []) {
    const need = materialId(n.kind, at);
    if (stock(g, need) >= n.count) continue;
    return toGet(need, n.count * Math.min(40, batch), depth + 1);
  }
  const task: Task = { kind: 'job', job, tier: at };
  return g.refusal(task) ? null : task;
}
function toPay(price: Price, patience: number): Task | null {
  if (price.gold > s.gold + g.derived.rate * 600 * patience) return null;
  for (const { id, count } of price.goods) {
    const task = toGet(id, count);
    if (task) return task;
  }
  return null;
}

const ARMOUR: Kind[] = mage ? ['robe', 'hat', 'boots', 'gloves', 'cloak'] : ['shield', 'plate', 'helm', 'boots', 'gloves', 'cloak'];

function shop(): void {
  while (claimQuest(g));
  // Changing over to the staff, and out of the metal, is a decision, not an improvement.
  if (mage) {
    const staff = s.bag
      .filter((i) => i.kind === 'staff' && canWear(levels(), i))
      .sort((a, b) => itemWorth(b, true) - itemWorth(a, true))[0];
    if (staff && !isMage(s)) g.wear(staff);
    if (isMage(s)) for (const slot of SLOTS) if (s.gear[slot] && KIND[s.gear[slot].kind].metal) g.takeOff(slot);
  }
  for (const item of bestInBag(g)) g.wear(item);
  if (s.bag.length > 22) g.salvage(s.bag.filter((i) => !i.unique && itemWorth(i) < itemWorth(s.gear[KIND[i.kind].slot] ?? i) * 1.3));
  if (Object.keys(s.trinkets).length) sellTrinkets(g);
  for (const spot of SPOTS) if (spot.room.startsWith('field') ? g.fieldOpen(Number(spot.room.slice(6)) - 1) : true) openSpot(g, spot.room);
  for (const id of TOOL_IDS) while (buyTool(g, id));
  for (const slot of SLOTS) {
    const item = s.gear[slot] as Item | undefined;
    if (!item || (item.enchant && item.enchant.rank >= rankAt(levels().magic))) continue;
    const id = enchantsFor(item).find((e) => ENCHANTS[e].level <= levels().magic);
    if (id) enchant(g, item, id);
  }
  for (const b of [...BUILDINGS].reverse()) while (build(g, b.id));
  if (s.gold >= festivalPrice(g).gold * 2) holdFestival(g);
  for (const w of WISHES) buyWish(g, w.id);
  const crops = Math.min(reach('farm'), 9);
  s.patches.forEach((p, i) => {
    if (i < g.derived.patches && (p.crop < 0 || p.crop < crops - 3 || i % 4 !== p.crop % 4)) plant(g, i, Math.max(0, crops - (i % 4)));
  });
  s.drink = [9, 1, 2, 8].filter((t) => stock(g, materialId('potion', t)) > 0).slice(0, g.derived.flasks);
}

function choose(): [string, Task] {
  const field = g.furthest;
  const region = Math.floor(field / 3);
  const cook = reach('cook');
  const food = Array.from({ length: TIERS }, (_, t) => stock(g, materialId('meal', t)) * (t >= cook - 1 ? 1 : 0.4)).reduce(
    (a, b) => a + b,
    0,
  );
  if (field === 0) return ['fight', { kind: 'field', field: 0 }];
  if (food < 20) {
    const task = toGet(materialId('meal', cook), stock(g, materialId('meal', cook)) + 30);
    if (task) return ['food', task];
  }
  // Gear of the best metal for every place that lags behind it.
  const smith = Math.min(reach('smith'), Math.max(reach(mage ? 'magic' : 'attack'), reach('defence')));
  const wanted = Math.min(9, tierOfField(field));
  const arm: Kind = mage ? 'staff' : 'sword';
  if (isMage(s) && stock(g, materialId('rune', s.gear.weapon?.tier ?? 0)) < 30) {
    const task = toGet(materialId('rune', s.gear.weapon?.tier ?? 0), 120);
    if (task) return ['runes', task];
  }
  for (const kind of [arm, ...ARMOUR]) {
    const worn = s.gear[KIND[kind].slot];
    const tier = Math.min(wanted, Math.max(smith, 0));
    // A few tries are enough: what is worn may simply be better.
    if ((worn && worn.tier >= tier && (kind !== 'staff' || worn.kind === 'staff')) || (forged.get(`${kind}/${tier}`) ?? 0) > 5) continue;
    if (levels()[KIND[kind].needs ?? 'defence'] < levelOf(tier)) continue;
    const task: Task = { kind: 'forge', item: kind, tier };
    if (!g.refusal(task)) return ['forge', task];
    for (const need of recipe(kind, tier)) {
      const get = toGet(need.id, need.count);
      if (get) return ['gear', get];
    }
  }
  if (reach('smith') < wanted) {
    const task = toGet(materialId('bar', wanted), 10);
    if (task) return ['smith', task];
  }
  for (const id of TOOL_IDS) {
    const order = nextTool(g, id);
    if (!order || order.level > levels().smith) continue;
    const task = toPay(order, 1);
    if (task) return ['tools', task];
  }
  if (g.dungeonOpen(region) && !s.bosses[region] && outlook(g, region * 3 + 2, true).danger < 3 && s.time > sulk) {
    sulk = s.time + 1800;
    return ['dungeon', { kind: 'dungeon', region }];
  }
  if (Math.floor(s.time / 900) % 2 === 0) {
    for (const b of BUILDINGS) {
      const order = nextLevel(g, b.id);
      const task = order && toPay(order, 2);
      if (task) return ['build', task];
    }
    if (reach('magic') < wanted || levels().magic < 20) {
      const task: Task = { kind: 'job', job: 'rune', tier: reach('magic') };
      return ['magic', task];
    }
  }
  let to = field;
  while (to > 0 && outlook(g, to).danger > 1) to--;
  return ['fight', { kind: 'field', field: to }];
}

let sulk = 0;
let next = 0;
let hour = 0;
let what = 'fight';
while (s.time < hours * 3600) {
  if (s.time >= next && s.task.kind !== 'dungeon') {
    next = s.time + (s.time < 7200 ? 60 : 3600 / checks);
    shop();
    const [why, task] = choose();
    what = why;
    if (JSON.stringify(task) !== JSON.stringify(s.task)) g.setTask(task);
  }
  spent[what] = (spent[what] ?? 0) + 0.1;
  g.tick();
  if (s.time > (hour + 1) * 3600) {
    hour++;
    if (hour <= 4 || hour % 10 === 0) {
      const top = g.furthest;
      log(
        `  ${SKILL_IDS.map((id) => `${id.slice(0, 3)}${g.derived.levels[id]}`).join(' ')} | gold ${short(s.gold)} +${short(g.derived.rate * 60)}/min | field ${top + 1} ${outlook(g, top).seconds.toFixed(1)}s cost ${outlook(g, top).cost.toFixed(2)} guard ${(g.derived.guard / foeThreat(top)).toFixed(2)} hp ${g.derived.maxHp} | gear ${SLOTS.map((x) => s.gear[x]?.tier ?? '-').join('')} tools ${Object.values(s.tools).join('')} | houses ${Object.values(s.buildings).join('/')} | falls ${s.counts.deaths} elites ${s.counts.elites} maps ${s.map ? 1 : 0}`,
      );
    }
  }
}
console.log(
  Object.entries(spent)
    .map(([k, v]) => `${k} ${span(v)}`)
    .join('  '),
);
