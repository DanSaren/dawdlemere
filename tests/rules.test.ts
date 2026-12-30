import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { short, span } from '../src/core/format.ts';
import { random, weighted } from '../src/core/rng.ts';
import { ABILITY_IDS, ARMS, ART_LEVEL, ARTS, TREASURE } from '../src/game/content/abilities.ts';
import { BAG_IDS, BAG_ROOM, BAG_SIZE, BAGS, bagSpace } from '../src/game/content/bags.ts';
import { ENCHANT_IDS, ENCHANTS } from '../src/game/content/enchants.ts';
import { type Item, KIND, KINDS, PERKS, SLOTS, UNIQUES } from '../src/game/content/items.ts';
import { JOBS, MATERIAL_KINDS, MATERIAL_NAMES, materialId } from '../src/game/content/materials.ts';
import { POTIONS } from '../src/game/content/potions.ts';
import { QUESTS } from '../src/game/content/quests.ts';
import { DEED_IDS, RUMOURS, SECRETS, SONG_IDS, SONGS, SPOTS } from '../src/game/content/secrets.ts';
import { LEVEL_XP, levelAt, SKILL_IDS } from '../src/game/content/skills.ts';
import { APPROACH, CASTS, SPARK } from '../src/game/content/spells.ts';
import { TALENT_IDS, TALENTS, type TalentId } from '../src/game/content/talents.ts';
import { lessonOf, levelOf, TIERS, tierOfField } from '../src/game/content/tiers.ts';
import { TRINKET_IDS } from '../src/game/content/trinkets.ts';
import { BUILDINGS, buildingNeeds, levelCap } from '../src/game/content/village.ts';
import { DUNGEON, FIELDS, foeXp, REGIONS } from '../src/game/content/world.ts';
import { canWear, curioStars, itemNeeds, itemWorth } from '../src/game/derive.ts';
import type { GameEvent } from '../src/game/events.ts';
import { Game } from '../src/game/game.ts';
import { newState, type Task } from '../src/game/state.ts';
import { meet, useAbility } from '../src/game/systems/combat.ts';
import { gesture } from '../src/game/systems/deeds.ts';
import { harvest, plant } from '../src/game/systems/farm.ts';
import { catchWisp, dig, openSpot } from '../src/game/systems/finds.ts';
import { interest } from '../src/game/systems/growth.ts';
import { bestInBag, isSpare, makeItem, makeUnique, sellTrinkets, stow } from '../src/game/systems/loot.ts';
import { enchant, play, toggleDrink } from '../src/game/systems/magic.ts';
import { build, buyWish, claimQuest, festivalPrice, holdFestival, nextLevel } from '../src/game/systems/trade.ts';
import { buyTool, workTime } from '../src/game/systems/work.ts';
import { exportSave, importSave } from '../src/platform/save.ts';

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
  for (const id of SKILL_IDS) g.state.xp[id] = LEVEL_XP[90] as number;
  FIELDS.forEach((f, i) => (g.state.kills[i] = f.clear));
  for (const kind of ['sword', 'shield', 'helm', 'plate', 'gloves', 'boots', 'cloak'] as const)
    g.state.gear[KIND[kind].slot] = makeItem(g, kind, 9, 3);
  g.state.bank = { 'meal-10': 200 };
  g.changed();
  g.state.hp = g.derived.maxHp;
  return g;
};
/** Enough of everything to pay for anything. */
const rich = (g: Game): void => {
  g.state.gold = 1e12;
  for (const kind of MATERIAL_KINDS) for (let t = 0; t < TIERS; t++) g.state.bank[materialId(kind, t)] = 1e6;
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
  for (const seed of [1, 5, 9]) {
    const g = game(seed);
    until(g, () => g.fieldOpen(1), 600);
    assert.ok(g.state.gold > 15);
    assert.ok(g.state.time < 330, `took ${g.state.time}`);
    assert.equal(g.state.counts.deaths, 0);
  }
});

test('the same seed always gives the same game, also after a save', () => {
  const [a, b] = [game(5), game(5)];
  run(a, 900);
  run(b, 900);
  assert.deepEqual(a.state, b.state);
  const c = new Game(JSON.parse(JSON.stringify(a.state)));
  run(a, 300);
  run(c, 300);
  assert.deepEqual(a.state, c.state);
});

test('a save from 2.0.0 opens with everything in it, and goes on', () => {
  const text = readFileSync(new URL('save-2.0.0.txt', import.meta.url), 'utf8');
  const state = importSave(text);
  const before = JSON.parse(Buffer.from(text.trim().split(':')[1] as string, 'base64').toString('utf8'));
  const { spell, charge, bags, ...known } = JSON.parse(JSON.stringify(state));
  const { spill, row, vein, risen, ...act } = known.act;
  known.act = act;
  // Abilities have been renamed since; the test after next looks at that.
  for (const s of [known, before]) for (const key of ['auto', 'cooldowns']) delete s[key];
  assert.deepEqual(known, before, 'nothing is lost or changed');
  assert.deepEqual([spell, charge, bags], [null, { tier: 0, left: 0 }, []], 'and what is new starts out empty');
  assert.deepEqual([spill, row, vein, risen], [0, 0, 0, false]);
  const g = new Game(state);
  assert.ok(g.derived.totalLevel > 400);
  run(g, 120);
  assert.ok(g.state.time > before.time + 100);
});

// ---- Work and what it teaches

test('work that has become easy teaches less and less, and then nothing', () => {
  assert.equal(lessonOf(0, 1), 1);
  assert.equal(lessonOf(0, levelOf(1)), 1, 'full until the next tier is there');
  assert.ok(lessonOf(0, 17) < 1 && lessonOf(0, 17) > 0);
  assert.equal(lessonOf(0, 30), 0);
  assert.equal(lessonOf(9, 99), 1, 'the last tier never goes stale');
  // However long someone fells apple trees, they never get past the point where it teaches nothing.
  const g = game();
  g.state.xp.wood = LEVEL_XP[24] as number;
  g.changed();
  g.setTask({ kind: 'job', job: 'wood', tier: 0 });
  run(g, 4 * 3600);
  assert.ok(g.derived.levels.wood <= 25);
  assert.ok((g.state.bank['log-1'] ?? 0) > 2000, 'but the logs keep coming');
});

test('the next tier always teaches more than the last', () => {
  for (const job of ['wood', 'mine', 'fish', 'rune'] as const)
    for (let t = 1; t < TIERS; t++) {
      const g = champion();
      g.state.bosses = [1, 1, 1, 1, 1];
      g.state.xp[JOBS[job].skill] = LEVEL_XP[levelOf(t)] as number;
      for (const id of Object.keys(g.state.tools) as (keyof typeof g.state.tools)[]) g.state.tools[id] = t;
      g.changed();
      const pace = (tier: number): number => (1.6 ** tier * interest(g, JOBS[job].skill, tier)) / workTime(g, { kind: 'job', job, tier });
      assert.ok(pace(t) > pace(t - 1) * 1.2, `${job} ${t}`);
    }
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

test('the forge takes what the recipe says and gives a piece of that tier', () => {
  const g = game();
  g.state.bank = { 'hide-1': 7, 'bar-1': 1 };
  assert.ok(g.setTask({ kind: 'forge', item: 'tunic', tier: 0 }));
  until(g, () => g.state.counts.crafted === 1, 60);
  assert.equal(g.state.bank['hide-1'], 0);
  assert.equal(g.state.bag.at(-1)?.kind, 'tunic');
});

test('better tools need the level, the goods and the gold, and make work faster', () => {
  const g = game();
  rich(g);
  assert.ok(!buyTool(g, 'axe'), 'Smithing 1 cannot work pewter');
  g.state.xp.smith = LEVEL_XP[10] as number;
  g.changed();
  const before = workTime(g, { kind: 'job', job: 'wood', tier: 0 });
  assert.ok(buyTool(g, 'axe'));
  assert.ok(workTime(g, { kind: 'job', job: 'wood', tier: 0 }) < before * 0.9);
});

test('closed roads and missing levels are refused', () => {
  const g = game();
  assert.equal(g.setTask({ kind: 'field', field: 1 }), false);
  assert.equal(g.setTask({ kind: 'dungeon', region: 0 }), false);
  assert.equal(g.setTask({ kind: 'job', job: 'wood', tier: 1 }), false);
  assert.equal(g.setTask({ kind: 'job', job: 'cook', tier: 0 }), false);
  assert.ok(g.setTask({ kind: 'job', job: 'wood', tier: 0 }));
});

// ---- Gear

test('gear asks for a level in the right skill', () => {
  const g = game();
  const plate = makeItem(g, 'plate', 2, 0);
  const staff = makeItem(g, 'staff', 2, 0);
  const ring = makeItem(g, 'ring', 5, 0);
  g.state.bag = [plate, staff, ring];
  assert.deepEqual(itemNeeds(plate), { skill: 'defence', level: 16 });
  assert.equal(itemNeeds(staff)?.skill, 'magic');
  assert.ok(!g.wear(plate) && !g.wear(staff));
  assert.ok(g.wear(ring), 'jewels ask nothing');
  g.state.xp.defence = LEVEL_XP[16] as number;
  g.changed();
  const guard = g.derived.guard;
  assert.ok(canWear(g.derived.levels, plate) && g.wear(plate));
  assert.ok(g.derived.guard > guard * 1.3, 'and it is worth it');
});

test('a new tier beats fine work of the old one, and epic work holds its own', () => {
  const g = game();
  for (const kind of ['sword', 'plate', 'shield'] as const)
    for (let t = 1; t < TIERS; t++) {
      const worth = (tier: number, rarity: 0 | 1 | 2 | 3): number => itemWorth({ id: 0, kind, tier, rarity, stats: {} });
      assert.ok(worth(t, 0) > worth(t - 1, 1) && worth(t, 1) > worth(t - 1, 3));
    }
  assert.ok(g);
});

test('the bag never overflows and never loses an upgrade', () => {
  const g = game();
  const gem = makeItem(g, 'sword', 0, 3);
  stow(g, gem, 'foe');
  for (let i = 0; i < 100; i++) stow(g, makeItem(g, 'boots', 0, 0), 'foe');
  assert.equal(g.state.bag.length, BAG_SIZE);
  assert.ok(g.state.bag.includes(gem));
  assert.ok((g.state.bank['hide-1'] ?? 0) > 50);
  const old = g.state.gear.weapon;
  assert.ok(g.wear(gem));
  assert.equal(g.state.gear.weapon, gem);
  assert.ok(old && g.state.bag.includes(old));
});

test('enchanting costs runes, stays on the piece and works', () => {
  const g = game();
  rich(g);
  const sword = g.state.gear.weapon;
  assert.ok(sword);
  assert.ok(!enchant(g, sword, 'edge'), 'Magic 1 is not enough');
  g.state.xp.magic = LEVEL_XP[40] as number;
  g.changed();
  const before = g.derived.attack;
  assert.ok(enchant(g, sword, 'edge'));
  assert.ok(g.derived.attack > before * 1.1);
  assert.ok(!enchant(g, sword, 'edge'), 'nothing to gain a second time');
  assert.ok(!enchant(g, sword, 'warding'), 'not on a weapon');
  assert.ok((g.state.bank['rune-1'] as number) < 1e6);
});

// ---- Fights

test('a dungeon gives its treasure, its bell and the next region', () => {
  const g = champion();
  const events: GameEvent[] = [];
  g.on((e) => events.push(e));
  const before = g.derived.maxHp;
  for (let region = 0; region < REGIONS.length; region++) {
    // Even a champion may slip once in a while.
    for (let tries = 0; tries < 5 && !g.state.bosses[region]; tries++) {
      assert.ok(g.setTask({ kind: 'dungeon', region }), `region ${region}`);
      until(g, () => g.state.task.kind !== 'dungeon', 1800);
    }
    assert.equal(g.state.bosses[region], 1, `boss ${region}`);
  }
  assert.deepEqual(g.state.treasures, ['bomb', 'bow', 'grapnel', 'lamp', 'handbell']);
  assert.ok(g.derived.maxHp > before);
  assert.equal(events.filter((e) => e.type === 'treasure').length, 5);
});

test('raising the shield in time stops a heavy blow and staggers the guardian', () => {
  const g = champion();
  for (const id of g.derived.abilities) g.state.auto[id] = false;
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
  for (const id of ['bomb', 'quick', 'strong', 'breath', 'finale'] as const) g.state.auto[id] = false;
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

test('elites are rare, tougher, and always leave something worth having', () => {
  const g = champion();
  g.setTask({ kind: 'field', field: 0 });
  let foes = 0;
  const drops: number[] = [];
  g.on((e) => {
    if (e.type === 'slain') foes++;
    if (e.type === 'item' && !e.melted && g.state.act.foe === null) drops.push(e.item.rarity);
  });
  until(g, () => g.state.counts.elites >= 12, 40000);
  const share = 12 / foes;
  assert.ok(share > 1 / 260 && share < 1 / 25, `one in ${foes / 12}`);
  assert.ok(drops.filter((r) => r >= 1).length >= 12);
  const other = champion();
  other.state.lured = true;
  meet(other, 3, false);
  assert.ok(other.state.act.foe?.elite, 'the tune brings one at once');
  assert.ok(!other.state.lured);
});

test('foes far below the hero teach nothing', () => {
  const g = champion();
  g.setTask({ kind: 'field', field: 0 });
  const xp = g.state.xp.attack;
  run(g, 300);
  assert.equal(g.state.xp.attack, xp);
  assert.ok(foeXp(14) > foeXp(0) * 50);
});

// ---- The village

test('a building level costs gold and goods, more of both each time', () => {
  const g = game();
  g.state.gold = 1e6;
  assert.ok(!build(g, 'beehive'), 'needs logs');
  g.state.bank['log-1'] = 6;
  assert.ok(build(g, 'beehive'));
  assert.equal(g.state.bank['log-1'], 0);
  assert.ok(g.derived.rate > 0);
  BUILDINGS.forEach((_, index) => {
    for (let level = 1; level < 50; level++) {
      const sum = (l: number): number => buildingNeeds(index, l).reduce((a, x) => a + x.count * 1.5 ** Number(x.id.split('-')[1]), 0);
      if ((level + 1) % 10 && level % 10) assert.ok(sum(level) >= sum(level - 1), `${index} ${level}`);
    }
  });
});

test('bells decide how far the village can grow', () => {
  const g = game();
  rich(g);
  while (build(g, 'beehive'));
  assert.equal(g.state.buildings.beehive, levelCap(0));
  assert.equal(nextLevel(g, 'beehive'), null);
  g.state.bosses[0] = 1;
  g.changed();
  assert.ok(build(g, 'beehive'));
});

test('crops grow by themselves, and feeding a house doubles it', () => {
  const g = game();
  g.state.gold = 1000;
  assert.ok(!plant(g, 5, 0), 'that patch is not dug yet');
  assert.ok(!plant(g, 0, 1), 'barley needs Farming 8');
  assert.ok(plant(g, 0, 0));
  run(g, 200);
  assert.ok((g.state.patches[0]?.grown ?? 0) >= 1);
  assert.ok(harvest(g, 0, true));
  assert.ok((g.state.bank['crop-1'] ?? 0) >= 5);
  g.state.buildings.beehive = 5;
  g.changed();
  const hungry = g.derived.rate;
  g.tick();
  assert.ok(Math.abs(g.derived.rate / hungry - 2) < 1e-9);
  g.state.bank['crop-1'] = 0;
  run(g, 121);
  assert.equal(g.derived.rate, hungry);
});

test('ripe crops do not wait for ever', () => {
  const g = game();
  g.state.gold = 1000;
  plant(g, 0, 0);
  until(g, () => g.state.counts.harvested > 0, 600);
  assert.ok((g.state.patches[0]?.grown ?? 1) < 1, 'and are sown again');
});

test('a festival takes what everybody brings, and nothing else', () => {
  const g = game();
  rich(g);
  g.state.buildings = { bakery: 9 };
  g.changed();
  const price = festivalPrice(g);
  assert.ok(price.goods.length === 3);
  assert.ok(holdFestival(g));
  assert.equal(g.state.lanterns, 3);
  assert.equal(g.state.buildings.bakery, 9, 'the village stays');
  assert.ok(buyWish(g, 'friends'));
  assert.ok(!buyWish(g, 'glimmer'), 'only one lantern left');
  const poor = game();
  assert.ok(!holdFestival(poor));
});

test('potions are drunk for as long as there are any, and no more at once than one can stand', () => {
  const g = game();
  g.state.bank['potion-2'] = 2;
  g.state.bank['potion-3'] = 2;
  toggleDrink(g, 1);
  toggleDrink(g, 2);
  assert.deepEqual(g.state.drink, [2], 'one flask at first');
  const guard = g.derived.guard;
  g.tick();
  assert.ok(g.derived.guard > guard * 1.1);
  run(g, 610);
  assert.equal(g.state.bank['potion-3'], 0);
  assert.equal(g.state.flasks.length, 0);
});

// ---- Secrets

test('spots need their treasure and open once', () => {
  const g = game();
  assert.ok(!openSpot(g, 'field-1'));
  g.state.treasures.push('bomb', 'bow');
  assert.ok(openSpot(g, 'field-1'));
  assert.ok(!openSpot(g, 'field-1'));
  assert.equal(g.state.pieces, 1);
  assert.ok(openSpot(g, 'work-1'));
  assert.deepEqual(g.state.songs, ['rain']);
  assert.equal(SPOTS.filter((s) => s.gives === 'piece').length % 4, 0, 'pieces make whole hearts');
});

test('songs work for whoever gets the notes right, taught or not', () => {
  const g = game();
  assert.equal(play(g, SONGS.bells.notes), null, 'no pipe yet');
  g.state.bosses[0] = 1;
  g.changed();
  assert.equal(play(g, '11111'), null);
  assert.equal(play(g, `33${SONGS.hunt.notes}`), 'hunt');
  assert.ok(g.state.lured && g.state.songs.includes('hunt'));
  g.state.lured = false;
  play(g, SONGS.hunt.notes);
  assert.ok(!g.state.lured, 'it needs a rest');
});

test('no song hides inside another', () => {
  for (const a of SONG_IDS) for (const b of SONG_IDS) if (a !== b) assert.ok(SONGS[a].notes !== SONGS[b].notes);
  for (const id of SONG_IDS) assert.match(SONGS[id].notes, /^[1-5]{5}$/);
});

test('a treasure map ends where it says', () => {
  const g = game();
  g.state.map = { field: 0, x: 100, y: 90 };
  assert.ok(!dig(g, 1, 100, 90));
  assert.ok(!dig(g, 0, 130, 90));
  assert.ok(dig(g, 0, 105, 95));
  assert.equal(g.state.map, null);
  assert.ok(g.state.bag.length >= 2);
  assert.ok(g.state.found.length >= 1);
  assert.ok(sellTrinkets(g) > 0);
});

test('odd deeds are noticed, once', () => {
  const g = game();
  g.state.gold = 1000;
  for (let i = 0; i < 12; i++) gesture(g, 'hen');
  assert.deepEqual(g.state.deeds, ['hens']);
  assert.equal(g.state.hp, 1);
  for (let i = 0; i < 30; i++) gesture(g, 'pet');
  for (let i = 0; i < 5; i++) gesture(g, 'coin');
  assert.deepEqual(g.state.deeds, ['hens', 'petting', 'wishing']);
  run(g, 1801);
  assert.ok(g.state.deeds.includes('dawdle'));
  const wisdom = g.derived.stats.wisdom;
  g.touch();
  gesture(g, 'code');
  assert.ok(g.derived.stats.wisdom > wisdom, 'every secret helps a little');
  const events = g.state.deeds.length;
  gesture(g, 'code');
  assert.equal(g.state.deeds.length, events);
});

test('every deed can be done', () => {
  const g = champion();
  g.state.gold = 1e6;
  for (let i = 0; i < 40; i++) for (const what of ['hen', 'pet', 'coin', 'rumour', 'lawn', 'code'] as const) gesture(g, what);
  g.emit({ type: 'dressed' });
  SLOTS.slice(0, 4).forEach((slot, i) => {
    const old = g.state.gear[slot];
    if (old) g.state.gear[slot] = { ...old, rarity: i as 0 | 1 | 2 | 3 };
  });
  g.emit({ type: 'dressed' });
  for (let i = 0; i < 25; i++) g.emit({ type: 'burnt', id: 'meal-1' });
  g.state.counts.deaths = 10;
  g.emit({ type: 'down', elite: false });
  g.emit({ type: 'harvest', tier: 0, count: 15, giant: true, byHand: true });
  g.emit({ type: 'met', boss: true, elite: false, field: 2 });
  for (let i = 0; i < 3; i++) g.emit({ type: 'blocked', heavy: true });
  g.state.gear = { weapon: makeUnique(g, 'peeler') };
  g.state.elites = FIELDS.map(() => 1);
  g.state.hp = 5;
  g.emit({ type: 'slain', field: 0, boss: false, elite: true, gold: 0 });
  for (let i = 0; i < 10; i++) g.emit({ type: 'slain', field: 2, boss: true, elite: false, gold: 0 });
  run(g, 1);
  g.state.marks.still = 1799.95;
  g.tick();
  assert.deepEqual(
    [...DEED_IDS].filter((id) => !g.state.deeds.includes(id)),
    [],
  );
});

test('wisps pay whoever catches them', () => {
  const g = game();
  until(g, () => g.state.wisp.left > 0, 400);
  assert.ok(catchWisp(g));
  assert.ok(!catchWisp(g));
});

// ---- Content

test('every errand can be finished and pays', () => {
  const g = champion();
  const s = g.state;
  s.bosses = REGIONS.map(() => 25);
  s.elites = FIELDS.map(() => 1);
  s.curios = FIELDS.map(() => 50);
  s.spots = SPOTS.map((x) => x.room);
  s.songs = [...SONG_IDS];
  s.found = [...TRINKET_IDS];
  s.pieces = 12;
  s.xp.attack = 1e9;
  for (const b of BUILDINGS) s.buildings[b.id] = 40;
  for (const k of Object.keys(s.counts) as (keyof typeof s.counts)[]) s.counts[k] = 99;
  s.tools.axe = 3;
  g.changed();
  while (claimQuest(g));
  assert.equal(s.quest, QUESTS.length);
});

test('content is complete and consistent', () => {
  assert.equal(FIELDS.length, 15);
  assert.equal(DUNGEON.at(-1), 'boss');
  assert.equal(new Set(REGIONS.map((r) => r.dungeon.treasure)).size, 5);
  for (const kind of MATERIAL_KINDS) assert.equal(MATERIAL_NAMES[kind].length, TIERS, kind);
  assert.equal(POTIONS.length, TIERS);
  assert.equal(BUILDINGS.length, TIERS, 'one crop for every building');
  assert.deepEqual(
    FIELDS.map((_, i) => tierOfField(i)),
    [0, 0, 1, 2, 2, 3, 4, 4, 5, 6, 6, 7, 8, 8, 9],
  );
  for (const s of SPOTS) assert.ok(TREASURE[s.tool].opens, s.room);
  assert.equal(SECRETS, SPOTS.length + SONG_IDS.length + DEED_IDS.length);
  for (const id of ENCHANT_IDS) assert.ok(ENCHANTS[id].slots.length > 0);
  for (const kind of KINDS) assert.ok(Object.keys(KIND[kind].recipe).length > 0);
  const elites = Object.values(UNIQUES).filter((u) => u.from === 'elite');
  assert.deepEqual(
    elites.map((u) => u.at).sort((a, b) => a - b),
    FIELDS.map((_, i) => i),
    'every elite has a piece of its own',
  );
  const used = new Set(Object.values(UNIQUES).map((u) => u.perk));
  assert.deepEqual(
    Object.keys(PERKS).filter((p) => !used.has(p as keyof typeof PERKS)),
    [],
  );
  assert.equal(new Set(FIELDS.map((f) => f.elite.name)).size, 15);
  assert.ok(RUMOURS.length >= 12, 'enough to hear a dozen');
  assert.equal(curioStars(0), 0);
  assert.equal(curioStars(50), 5);
});

test('whatever is worn can be seen', () => {
  const { layers, poses } = JSON.parse(readFileSync(new URL('../src/assets/wardrobe.json', import.meta.url), 'utf8')) as {
    layers: { slot: string; looks: Record<string, unknown[]> }[];
    poses: Record<string, number>;
  };
  const frames = Object.values(poses).reduce((a, b) => a + b, 0);
  for (const { looks } of layers) for (const places of Object.values(looks)) assert.equal(places.length, frames);
  for (const slot of ['head', 'body'] as const)
    for (const kind of KINDS.filter((k) => KIND[k].slot === slot))
      assert.ok(
        layers.some((l) => l.slot === slot && l.looks[kind]?.some(Boolean)),
        kind,
      );
  for (const slot of ['hands', 'feet', 'cloak', 'shield', 'amulet']) assert.ok(layers.some((l) => l.slot === slot));
});

// ---- Magic

/** Somebody with a staff of a tier, and the level for it. */
const mage = (tier: number, runes: Record<string, number> = {}): Game => {
  const g = champion();
  g.state.bosses.fill(1);
  g.state.gear = { weapon: makeItem(g, 'staff', tier, 0) };
  for (let t = 0; t < TIERS; t++) delete g.state.bank[materialId('rune', t)];
  Object.assign(g.state.bank, runes);
  for (const id in g.state.auto) g.state.auto[id as 'quick'] = false;
  g.changed();
  return g;
};

test('a staff casts the best spell there are runes for, and never one above it', () => {
  const g = mage(3, { 'rune-2': 1, 'rune-9': 50 });
  assert.equal(g.derived.spell, 1, 'the ninth rune is of no use to this staff');
  g.state.bank['rune-4'] = 5;
  g.changed();
  assert.equal(g.derived.spell, 3);
  g.state.spell = 1;
  g.changed();
  assert.equal(g.derived.spell, 1, 'unless another was chosen');
  assert.equal(mage(3).derived.spell, SPARK, 'and a spark costs nothing');
  assert.equal(champion().derived.spell === null, champion().state.gear.weapon?.kind !== 'staff');
});

test('a rune is good for ten casts, and the next best spell follows the last', () => {
  const g = mage(1, { 'rune-2': 1, 'rune-1': 1 });
  // Before anybody has taught them to be thrifty.
  g.state.xp.magic = LEVEL_XP[30] as number;
  g.changed();
  const cast: number[] = [];
  g.on((e) => e.type === 'cast' && cast.push(e.spell));
  g.setTask({ kind: 'field', field: 14 });
  while (cast.length < CASTS * 2 + 3) {
    g.state.hp = g.derived.maxHp;
    g.tick();
    // What foes leave behind would only confuse the count.
    if ((g.state.bank['rune-10'] ?? 0) > 0) delete g.state.bank['rune-10'];
  }
  assert.deepEqual(cast.slice(0, 23), [...Array(CASTS).fill(1), ...Array(CASTS).fill(0), SPARK, SPARK, SPARK]);
  assert.ok(!g.state.bank['rune-1'] && !g.state.bank['rune-2']);
});

test('nobody starts a fight but the hero', () => {
  for (const g of [champion(), mage(2, { 'rune-3': 500 })]) {
    let [hits, bites] = [0, 0];
    g.on((e) => {
      if (e.type === 'hit') hits++;
      if (e.type === 'hurt' || e.type === 'blocked') bites++;
    });
    for (const id in g.state.auto) g.state.auto[id as 'quick'] = false;
    g.setTask({ kind: 'field', field: 14 });
    while (g.state.act.phase !== 'fight') g.tick();
    const { foe } = g.state.act;
    const reach = foe?.reach;
    for (let i = 0; i < 300; i++) {
      g.state.act.swing = 5;
      g.tick();
    }
    assert.ok(hits === 0 && bites === 0 && foe?.reach === reach, 'it waits for as long as the hero does');
    // Sturdy enough to live to its own first blow.
    if (foe) foe.hp = 1e15;
    g.state.act.swing = 0;
    for (let i = 0; i < 300 && !bites; i++) {
      g.state.hp = g.derived.maxHp;
      g.tick();
    }
    assert.ok(hits > 0 && bites > 0, 'and answers after the first blow');
  }
});

test('magic keeps its distance, and metal gets in its way', () => {
  const g = mage(0, { 'rune-1': 500 });
  g.setTask({ kind: 'field', field: 14 });
  let met = -1;
  let first = -1;
  g.on((e) => {
    if (e.type === 'met') [met, first] = [g.state.time, -1];
    if ((e.type === 'hurt' || e.type === 'blocked') && first < 0) first = g.state.time - met;
  });
  while (first < 0) g.tick();
  assert.ok(first > APPROACH * 0.7, 'nobody is hit before somebody has come close');

  const plain = g.derived;
  g.state.gear.body = makeItem(g, 'plate', 0, 0);
  g.changed();
  assert.ok(Math.abs(g.derived.attack / plain.attack - (1 - (KIND.plate.metal as number))) < 0.01);
  g.state.gear.body = makeItem(g, 'robe', 0, 0);
  g.changed();
  assert.ok(g.derived.attack > plain.attack && g.derived.unmetalled === 1);
  // The same metal means nothing to a blade.
  g.state.gear = { weapon: makeItem(g, 'sword', 0, 0) };
  g.changed();
  const bare = g.derived.attack;
  g.state.gear.body = makeItem(g, 'plate', 0, 0);
  g.changed();
  assert.equal(g.derived.attack, bare);
});

test('the best for a mage is cloth, and the other way to fight is never thrown away', () => {
  const g = mage(2);
  const [plate, robe, shield, sword] = (['plate', 'robe', 'shield', 'sword'] as const).map((k) => makeItem(g, k, 2, 0)) as [
    Item,
    Item,
    Item,
    Item,
  ];
  g.state.bag = [plate, robe, shield, sword];
  assert.deepEqual(bestInBag(g), [robe]);
  assert.ok(!isSpare(g, sword), 'one may want to change one’s mind');
});

// ---- Abilities

test('what a hero can do depends on what is in the hand', () => {
  const g = champion();
  const names = new Set<string>();
  for (const arm of ARMS) {
    g.state.gear.weapon = makeItem(g, arm, 5, 0);
    g.changed();
    assert.deepEqual(g.derived.abilities.slice(0, ARTS.length), [...ARTS]);
    for (const id of ['quick', 'strong', 'finale'] as const) {
      const a = g.ability(id);
      assert.ok(!names.has(a.name), a.name);
      names.add(a.name);
      assert.equal(a.spell === true, arm === 'staff', 'spells are for staves, and for nothing else');
    }
  }
  // A staff in the hands of somebody who only knows swords, and the other way round.
  for (const id of ['attack', 'magic'] as const) g.state.xp[id] = 0;
  g.state.xp.attack = LEVEL_XP[ART_LEVEL.strong] as number;
  g.state.gear.weapon = makeItem(g, 'sword', 0, 0);
  g.changed();
  assert.ok(g.derived.abilities.includes('strong') && !g.derived.abilities.includes('breath'));
  g.state.gear.weapon = makeItem(g, 'staff', 0, 0);
  g.changed();
  assert.ok(!g.derived.abilities.includes('quick'));
});

test('abilities saved under their old names are still ticked or not', () => {
  const old = JSON.parse(JSON.stringify(newState(3)));
  old.auto = {
    shield: false,
    spin: false,
    ember: true,
    mend: false,
    starfall: true,
    bomb: false,
    bow: true,
    grapnel: true,
    lamp: true,
    handbell: true,
  };
  const { auto } = importSave(exportSave(old));
  assert.deepEqual(
    ABILITY_IDS.map((id) => auto[id]),
    [false, false, true, false, true, false, true, true, true, true],
  );
});

// ---- Along the way

/** A champion who has just learned one thing more, and nothing beyond it. */
const taught = (id: TalentId, task?: Task): Game => {
  const g = champion();
  g.state.bosses.fill(1);
  rich(g);
  g.state.xp[TALENTS[id].skill] = LEVEL_XP[TALENTS[id].level] as number;
  g.changed();
  assert.ok(g.derived.talents.has(id));
  if (task) assert.ok(g.setTask(task), id);
  return g;
};
const heard = (g: Game): GameEvent[] => {
  const all: GameEvent[] = [];
  g.on((e) => all.push(e));
  return all;
};

test('every skill teaches something all the way up, and never takes anything back', () => {
  const rules = ['derive', 'game', ...['combat', 'farm', 'finds', 'loot', 'magic', 'trade', 'work'].map((f) => `systems/${f}`)]
    .map((f) => readFileSync(new URL(`../src/game/${f}.ts`, import.meta.url), 'utf8'))
    .join();
  const drawn = JSON.parse(readFileSync(new URL('../src/assets/atlas.json', import.meta.url), 'utf8')) as Record<string, unknown>;
  for (const id of TALENT_IDS) {
    assert.ok(TALENTS[id].gives || rules.includes(`'${id}'`), `${id} does nothing`);
    assert.ok(TALENTS[id].icon in drawn, `${id} has no picture`);
  }
  for (const skill of SKILL_IDS) {
    const arts = skill === 'attack' || skill === 'magic' ? ARTS.slice(1).map((a) => ART_LEVEL[a]) : [];
    const levels = [...arts, ...TALENT_IDS.filter((id) => TALENTS[id].skill === skill).map((id) => TALENTS[id].level)].sort(
      (a, b) => a - b,
    );
    assert.ok(levels.length >= 8, skill);
    assert.ok((levels[0] as number) <= 12 && levels.at(-1) === 99, skill);
    levels.forEach((level, i) => assert.ok(level - (levels[i - 1] ?? 0) <= 21, `${skill} teaches nothing for long before ${level}`));
  }
  // What people had before 2.5.0, they keep.
  const old = { opener: 20, flurry: 55, watchful: 10, parry: 30, riposte: 58, tough: 25, splitter: 20, prospector: 20, netter: 20 };
  const more = { greenhand: 20, masterwork: 40, leftovers: 30, secondflask: 25, thirdflask: 60, tracker: 15, trophy: 40 };
  for (const [id, level] of Object.entries({ ...old, ...more })) assert.ok(TALENTS[id as TalentId].level <= level, id);
});

test('what is learned in a fight shows in the fight', () => {
  // The last word: nobody hangs on by a thread.
  const last = taught('lastword', { kind: 'field', field: 14 });
  last.on((e) => {
    const { foe } = last.state.act;
    if (e.type === 'hurt' && foe) assert.ok(foe.hp >= foe.max * 0.1);
  });
  run(last, 120);

  // Once in a fight, and only once.
  const brave = taught('nottoday');
  const events = heard(brave);
  brave.state.gear = {};
  brave.state.bank = {};
  brave.changed();
  brave.setTask({ kind: 'field', field: 14 });
  until(brave, () => brave.state.counts.deaths > 0);
  assert.equal(events.filter((e) => e.type === 'boon' && e.id === 'nottoday').length, 1);

  // A fall in a dungeon does not cost the way back, the first time.
  const lost = taught('wherewasi');
  lost.setTask({ kind: 'dungeon', region: 4 });
  const fall = (): void => {
    until(lost, () => lost.state.act.phase === 'fight');
    Object.assign(lost.state.act, { phase: 'down', left: 1, foe: null });
    until(lost, () => lost.state.act.phase !== 'down');
  };
  lost.state.act.step = 2;
  fall();
  assert.equal(lost.state.task.kind, 'dungeon');
  assert.equal(lost.state.act.step, 2);
  fall();
  assert.equal(lost.state.task.kind, 'field');
});

test('what is learned at work shows in the stores', () => {
  const tally = (id: TalentId, task: Task, what: string, pieces = 400): number => {
    const g = taught(id);
    // Only this one, so that nothing else gets into the count.
    for (const other of SKILL_IDS) if (other !== TALENTS[id].skill) g.state.xp[other] = 0;
    g.changed();
    assert.ok(g.setTask(task), id);
    const before = g.state.bank[what] as number;
    let made = 0;
    g.on((e) => {
      if (e.type === 'made') made++;
      if (e.type !== 'item' || e.from !== 'forge') return;
      made++;
      // A full bag would be taken apart, and put bars back.
      g.state.bag = [];
    });
    until(g, () => made >= pieces, 7200);
    return ((g.state.bank[what] as number) - before) / made;
  };
  assert.ok(tally('twotrees', { kind: 'job', job: 'wood', tier: 0 }, 'log-1') > 2);
  assert.ok(tally('ladle', { kind: 'job', job: 'cook', tier: 0 }, 'meal-1') > 2);
  assert.ok(tally('shavings', { kind: 'job', job: 'smelt', tier: 0 }, 'ore-1') === -2, 'only the wood is spared');
  const ore = tally('clean', { kind: 'job', job: 'smelt', tier: 0 }, 'ore-1');
  assert.ok(ore > -1.9 && ore < -1.7);
  assert.ok(
    Math.abs(tally('measure', { kind: 'forge', item: 'sword', tier: 0 }, 'bar-1', 300) / (KIND.sword.recipe.bar ?? 1) + 0.75) < 0.08,
  );

  const still = taught('patience', { kind: 'job', job: 'fish', tier: 0 });
  const first = workTime(still, still.state.task);
  run(still, 300);
  assert.ok(Math.abs(first / workTime(still, still.state.task) - 1.25) < 0.03, 'a quarter faster, and no more than that');
  const { met } = still.state.act;
  still.setTask({ kind: 'job', job: 'fish', tier: 1 });
  assert.equal(still.state.act.row, 0);
  assert.equal(still.state.act.met, met);

  const mark = taught('mark', { kind: 'forge', item: 'sword', tier: 0 });
  const made = heard(mark);
  run(mark, 600);
  const forged = made.filter((e) => e.type === 'item');
  assert.ok(forged.length > 20 && forged.every((e) => e.type === 'item' && e.item.rarity > 0));
});

test('a scarecrow picks what is ripe and leaves the giants', () => {
  const g = taught('scarecrow');
  plant(g, 0, 0);
  plant(g, 1, 0);
  Object.assign(g.state.patches[0] as object, { grown: 1 });
  Object.assign(g.state.patches[1] as object, { grown: 1, giant: true });
  const events = heard(g);
  run(g, 1);
  assert.equal(events.filter((e) => e.type === 'harvest').length, 1);
  assert.equal(g.state.patches[1]?.giant, true);
});

test('a flask that is never quite empty needs one potion, and one that is does not', () => {
  const g = taught('refill');
  g.state.bank['potion-1'] = 1;
  toggleDrink(g, 0);
  run(g, 1000);
  assert.equal(g.state.bank['potion-1'], 1);
  assert.equal(g.state.flasks.length, 1);
  g.state.bank['potion-1'] = 0;
  run(g, 1000);
  assert.equal(g.state.flasks.length, 0);
});

test('bags are earned, one for every corner of the game, and each only once', () => {
  const g = champion();
  const events = heard(g);
  run(g, 5);
  assert.equal(bagSpace(g.state), BAG_SIZE);
  const { counts, elites, found } = g.state;
  const earn = [
    () => (counts.bounties = 5),
    () => found.push(...TRINKET_IDS.slice(0, 12)),
    () => (counts.maps = 5),
    () => (counts.festivals = 3),
    () => elites.fill(1, 0, 8),
  ];
  earn.forEach((deed, i) => {
    assert.equal(BAG_IDS.filter((id) => BAGS[id].progress(g.state)[0] >= BAGS[id].progress(g.state)[1]).length, i);
    deed();
    run(g, 20);
    assert.equal(bagSpace(g.state), BAG_SIZE + (i + 1) * BAG_ROOM);
  });
  assert.deepEqual(
    events.flatMap((e) => (e.type === 'bag' ? [e.id] : [])),
    BAG_IDS,
  );
  for (let i = 0; i < 200; i++) stow(g, makeItem(g, 'sword', 9, 3), 'foe');
  assert.equal(g.state.bag.length, BAG_SIZE + 5 * BAG_ROOM);
});
