import assert from 'node:assert/strict';
import { test } from 'node:test';
import { short, span } from '../src/core/format.ts';
import { random, weighted } from '../src/core/rng.ts';
import { catchUp } from '../src/game/catchup.ts';
import { ABILITIES } from '../src/game/content/abilities.ts';
import { KIND, UNIQUES } from '../src/game/content/items.ts';
import { JOBS, materialId } from '../src/game/content/materials.ts';
import { QUESTS } from '../src/game/content/quests.ts';
import { LEVEL_XP, levelAt } from '../src/game/content/skills.ts';
import { BUILDINGS } from '../src/game/content/village.ts';
import { DUNGEON, FIELDS, REGIONS } from '../src/game/content/world.ts';
import { curioStars, itemWorth } from '../src/game/derive.ts';
import type { GameEvent } from '../src/game/events.ts';
import { Game } from '../src/game/game.ts';
import { BAG_SIZE, newState } from '../src/game/state.ts';
import { meet, useAbility } from '../src/game/systems/combat.ts';
import { catchWisp, openSecret } from '../src/game/systems/finds.ts';
import { makeItem, makeUnique, stow } from '../src/game/systems/loot.ts';
import {
  affordable,
  buildingPrice,
  buyBuilding,
  buyFitting,
  buyPerk,
  buyWork,
  claimQuest,
  holdFestival,
  lanternsWaiting,
} from '../src/game/systems/trade.ts';

const game = (seed = 7): Game => new Game(newState(seed));
const run = (g: Game, seconds: number): void => {
  for (let i = 0; i < seconds * 10; i++) g.tick();
};
const until = (g: Game, done: () => boolean, limit = 3600): void => {
  for (let i = 0; i < limit * 10 && !done(); i++) g.tick();
  assert.ok(done(), 'never happened');
};
/** A hero who can go anywhere and hurt anything. */
const champion = (): Game => {
  const g = game();
  for (const id of Object.keys(g.state.xp) as (keyof typeof g.state.xp)[]) g.state.xp[id] = LEVEL_XP[90] as number;
  FIELDS.forEach((f, i) => (g.state.kills[i] = f.clear));
  for (const kind of ['sword', 'shield', 'hood', 'tunic', 'boots'] as const) g.state.gear[KIND[kind].slot] = makeItem(g, kind, 15, 3);
  g.state.fittings = { edge: 25, padding: 25, soles: 25, axe: 25, pick: 25, rod: 25 };
  g.state.bank = { 'meal-5': 200 };
  g.changed();
  g.state.hp = g.derived.maxHp;
  return g;
};

test('numbers read well', () => {
  assert.deepEqual(
    [0, 7.94, 999, 1000, 12345, 999999, 1.5e6, 2.349e9].map((n) => short(n)),
    ['0', '7', '999', '1.00K', '12.3K', '1.00M', '1.50M', '2.34B'],
  );
  assert.equal(short(7.94, 1), '7.9');
  assert.deepEqual([4, 75, 4000, 90000].map(span), ['4s', '1m 15s', '1h 6m', '1d 1h']);
});

test('levels follow the table', () => {
  assert.equal(levelAt(0), 1);
  for (let level = 2; level <= 99; level++) {
    assert.equal(levelAt(LEVEL_XP[level] as number), level);
    assert.equal(levelAt((LEVEL_XP[level] as number) - 1), level - 1);
  }
  assert.equal(levelAt(1e12), 99);
});

test('weights are honoured', () => {
  const s = { seed: 3 };
  const seen = [0, 0, 0];
  for (let i = 0; i < 20000; i++) (seen[weighted(s, [1, 2, 7])] as number)++;
  assert.ok(Math.abs((seen[2] as number) / 20000 - 0.7) < 0.02);
  assert.ok(random(s) >= 0 && random(s) < 1);
});

test('the first minutes: foes fall, gold comes, the road opens', () => {
  const g = game();
  until(g, () => g.fieldOpen(1), 600);
  assert.ok(g.state.gold > 25);
  assert.ok(g.state.time < 300, `took ${g.state.time}`);
  assert.equal(g.state.counts.deaths, 0);
});

test('the same seed always gives the same game', () => {
  const [a, b] = [game(5), game(5)];
  run(a, 900);
  run(b, 900);
  assert.deepEqual(a.state, b.state);
});

test('being away follows the same rules as being there', () => {
  const [a, b] = [game(5), game(5)];
  a.watched = false;
  run(a, 1200);
  a.watched = true;
  const report = catchUp(b, 1200);
  assert.deepEqual(a.state, b.state);
  assert.equal(report.kills, a.state.counts.kills);
  assert.equal(catchUp(b, 1e9).seconds, 12 * 3600);
});

test('a save survives a round trip and goes on identically', () => {
  const a = game(9);
  run(a, 300);
  const b = new Game(JSON.parse(JSON.stringify(a.state)));
  run(a, 300);
  run(b, 300);
  assert.deepEqual(a.state, b.state);
});

test('work turns ore and logs into bars, then goes back outside', () => {
  const g = game();
  g.state.bank = { 'ore-1': 6, 'log-1': 3 };
  const events: GameEvent[] = [];
  g.on((e) => events.push(e));
  assert.ok(g.setTask({ kind: 'job', job: 'smelt', tier: 0 }));
  until(g, () => g.state.task.kind === 'field', 60);
  assert.equal(g.state.bank['bar-1'], 3);
  assert.equal(g.state.bank['ore-1'], 0);
  assert.ok(events.some((e) => e.type === 'ranout'));
});

test('closed roads and missing levels are refused', () => {
  const g = game();
  assert.equal(g.setTask({ kind: 'field', field: 1 }), false);
  assert.equal(g.setTask({ kind: 'dungeon', region: 0 }), false);
  assert.equal(g.setTask({ kind: 'job', job: 'wood', tier: 1 }), false);
  assert.equal(g.setTask({ kind: 'job', job: 'cook', tier: 0 }), false);
  assert.ok(g.setTask({ kind: 'job', job: 'wood', tier: 0 }));
});

test('a dungeon gives its treasure, its bell and the next region', () => {
  const g = champion();
  const events: GameEvent[] = [];
  g.on((e) => events.push(e));
  const before = g.derived.maxHp;
  for (let region = 0; region < REGIONS.length; region++) {
    assert.ok(g.setTask({ kind: 'dungeon', region }), `region ${region}`);
    until(g, () => g.state.task.kind !== 'dungeon', 900);
    assert.equal(g.state.bosses[region], 1, `boss ${region}`);
  }
  assert.deepEqual(g.state.treasures, ['bomb', 'bow', 'grapnel', 'lamp', 'handbell']);
  assert.ok(g.derived.maxHp > before);
  assert.equal(events.filter((e) => e.type === 'treasure').length, 5);
});

test('raising the shield in time stops a heavy blow and staggers the guardian', () => {
  const g = champion();
  g.state.auto.spin = false;
  g.setTask({ kind: 'dungeon', region: 4 });
  meet(g, 14, true);
  until(g, () => (g.state.act.foe?.windup ?? 0) > 0, 60);
  while ((g.state.act.foe?.windup ?? 0) > 0.3) g.tick();
  const hp = g.state.hp;
  assert.ok(useAbility(g, 'shield', true));
  run(g, 0.5);
  assert.ok(g.state.hp >= hp);
  assert.ok((g.state.act.foe?.stun ?? 0) > 1);
});

test('the right treasure during a wind-up is a weak point', () => {
  const g = champion();
  g.state.treasures = ['bomb'];
  g.state.auto.bomb = false;
  g.changed();
  g.setTask({ kind: 'dungeon', region: 0 });
  meet(g, 2, true);
  const foe = g.state.act.foe;
  assert.ok(foe);
  foe.hp = 1e12;
  until(g, () => foe.windup > 0, 60);
  assert.ok(useAbility(g, 'bomb', true));
  assert.equal(foe.windup, 0);
  assert.equal(g.state.counts.weak, 1);
  assert.ok(!useAbility(g, 'bomb', true), 'has to cool down');
});

test('fainting costs time, not belongings; a fairy prevents it', () => {
  const g = game();
  g.state.bank = {};
  g.state.kills = FIELDS.map((f) => f.clear);
  g.state.bosses = [1, 1, 1, 1, 0];
  g.state.fairies = 1;
  g.changed();
  g.setTask({ kind: 'field', field: 14 });
  const { gold } = g.state;
  until(g, () => g.state.counts.deaths === 1, 300);
  assert.equal(g.state.fairies, 0);
  assert.ok(g.state.gold >= gold);
  until(g, () => g.state.act.phase === 'fight', 60);
});

test('the bag never overflows and never melts an upgrade', () => {
  const g = game();
  const gem = makeItem(g, 'sword', 15, 3);
  stow(g, gem, 'foe');
  for (let i = 0; i < 100; i++) stow(g, makeItem(g, 'boots', 1, 0), 'foe');
  assert.equal(g.state.bag.length, BAG_SIZE);
  assert.ok(g.state.bag.includes(gem));
  assert.ok((g.state.bank['bar-1'] ?? 0) > 50);
  const old = g.state.gear.weapon;
  g.wear(gem);
  assert.equal(g.state.gear.weapon, gem);
  assert.ok(old && g.state.bag.includes(old));
  gem.locked = true;
  assert.ok(itemWorth(gem) > itemWorth(old));
});

test('village prices add up', () => {
  const g = game();
  g.state.gold = 1000;
  const n = affordable(g, 'beehive');
  assert.ok(buildingPrice(g, 'beehive', n) <= 1000 && buildingPrice(g, 'beehive', n + 1) > 1000);
  let sum = 0;
  const one = game();
  one.state.gold = 1e9;
  for (let i = 0; i < n; i++) {
    sum += buildingPrice(one, 'beehive');
    assert.ok(buyBuilding(one, 'beehive'));
  }
  assert.ok(Math.abs(sum - buildingPrice(g, 'beehive', n)) < 1e-6);
  assert.ok(!buyWork(one, 'beehive'), 'needs logs');
  one.state.bank['log-1'] = 100;
  const before = one.derived.rate;
  assert.ok(buyWork(one, 'beehive'));
  assert.ok(Math.abs(one.derived.rate / before - 2) < 1e-9);
  one.state.bank['bar-1'] = 10;
  assert.ok(buyFitting(one, 'edge'));
});

test('a festival resets the village and nothing else', () => {
  const g = champion();
  g.state.buildings = { bakery: 30 };
  g.state.works = { bakery: 2 };
  assert.ok(!holdFestival(g));
  g.state.earned = 27e7;
  assert.equal(lanternsWaiting(g), 3);
  const level = g.derived.totalLevel;
  assert.ok(holdFestival(g));
  assert.equal(g.state.lanterns, 3);
  assert.deepEqual(g.state.buildings, {});
  assert.equal(g.derived.totalLevel, level);
  assert.ok(buyPerk(g, 'friends'));
  assert.ok(!buyPerk(g, 'wicks'), 'only two lanterns left');
});

test('secrets need their treasure and open once', () => {
  const g = game();
  assert.ok(!openSecret(g, 0));
  g.state.treasures.push('bomb');
  assert.ok(openSecret(g, 0));
  assert.ok(!openSecret(g, 0));
  assert.equal(g.state.pieces, 1);
  assert.equal(FIELDS.filter((f) => f.secret.gives === 'piece').length % 4, 0, 'pieces make whole hearts');
});

test('wisps come only to those who watch, and pay', () => {
  const g = game();
  until(g, () => g.state.wisp.left > 0, 400);
  assert.ok(catchWisp(g));
  assert.ok(!catchWisp(g));
  const away = game();
  catchUp(away, 3600);
  assert.equal(away.state.wisp.left, 0);
});

test('every errand can be finished and pays', () => {
  const g = champion();
  g.state.bosses = REGIONS.map(() => 25);
  g.state.curios = FIELDS.map(() => 50);
  g.state.secrets = FIELDS.map((_, i) => i);
  g.state.pieces = 8;
  g.state.xp.sword = 1e9;
  for (const b of BUILDINGS) {
    g.state.buildings[b.id] = 100;
    g.state.works[b.id] = 4;
  }
  Object.assign(g.state.counts, { cut: 9, crafted: 9, cooked: 99, bounties: 9, festivals: 9 });
  g.state.fittings.edge = 9;
  g.changed();
  while (claimQuest(g));
  assert.equal(g.state.quest, QUESTS.length);
});

test('content is complete and consistent', () => {
  assert.equal(FIELDS.length, 15);
  assert.equal(DUNGEON.at(-1), 'boss');
  assert.ok(DUNGEON.indexOf('chest') > 0);
  assert.equal(new Set(REGIONS.map((r) => r.dungeon.treasure)).size, 5);
  for (const f of FIELDS) assert.ok(ABILITIES[f.secret.tool].opens, f.name);
  for (let region = 0; region < 5; region++) assert.equal(Object.values(UNIQUES).filter((u) => u.region === region).length, 2);
  assert.equal(curioStars(0), 0);
  assert.equal(curioStars(50), 5);
  assert.equal(materialId(JOBS.smelt.makes, 4), 'bar-5');
  const g = game();
  for (const id of Object.keys(UNIQUES)) assert.equal(makeUnique(g, id).rarity, 4);
});
