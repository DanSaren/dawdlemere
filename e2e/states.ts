import { ABILITY_IDS } from '../src/game/content/abilities.ts';
import { KIND, KINDS, type Rarity } from '../src/game/content/items.ts';
import { MATERIAL_KINDS, materialId } from '../src/game/content/materials.ts';
import { SPOTS, STONE_SONGS } from '../src/game/content/secrets.ts';
import { LEVEL_XP, SKILL_IDS } from '../src/game/content/skills.ts';
import { TRINKET_IDS } from '../src/game/content/trinkets.ts';
import { BUILDINGS } from '../src/game/content/village.ts';
import { FIELDS, REGIONS } from '../src/game/content/world.ts';
import { Game } from '../src/game/game.ts';
import { newState, type State } from '../src/game/state.ts';
import { makeItem, makeUnique } from '../src/game/systems/loot.ts';

/** A believable save from someone who has reached `region` (0 to 4), for tests and pictures. */
export function traveller(region: number, level: number): State {
  const g = new Game(newState(4));
  const { state: s } = g;
  const top = region * 3 + 2;
  const tier = region * 2 + 1;
  SKILL_IDS.forEach((id, i) => {
    const at = Math.max(2, level - ((i * 5) % 11));
    s.xp[id] = (LEVEL_XP[at] as number) + ((LEVEL_XP[at + 1] as number) - (LEVEL_XP[at] as number)) * ((i * 0.37 + 0.2) % 1);
  });
  FIELDS.forEach((f, i) => {
    if (i > top) return;
    s.kills[i] = f.clear * 3 - i;
    s.curios[i] = [9, 3, 21, 1, 8, 4, 2, 9, 1, 3, 0, 2, 1, 0, 1][i] as number;
    s.elites[i] = i < top ? ([3, 0, 2, 1, 0, 1, 1, 2, 0, 1, 0, 1, 0, 0][i] ?? 0) : 0;
  });
  for (let r = 0; r < region; r++) {
    s.bosses[r] = 6 - r;
    s.treasures.push((REGIONS[r] as (typeof REGIONS)[number]).dungeon.treasure);
  }
  g.changed();
  for (const { room, tool } of SPOTS) {
    const at = Number(room.split('-')[1]) - 1;
    const near = room.startsWith('field') ? at < top : at < region;
    if (near && s.treasures.includes(tool)) s.spots.push(room);
  }
  s.songs = STONE_SONGS.filter((_, r) => s.spots.includes(`work-${r + 1}`));
  for (const k of ['sword', 'shield', 'helm', 'plate', 'gloves', 'boots', 'cloak', 'ring', 'amulet'] as const)
    s.gear[KIND[k].slot] = makeItem(g, k, tier, ((k.length % 3) + 1) as Rarity);
  if (s.gear.weapon) s.gear.weapon.enchant = { id: 'edge', rank: 2 };
  for (let i = 0; i < 16; i++)
    s.bag.push(makeItem(g, KINDS[(i * 5) % KINDS.length] as (typeof KINDS)[number], Math.max(0, tier - (i % 2)), (i % 4) as Rarity, 0.3));
  if (region) {
    s.bag.push(makeUnique(g, 'peeler'));
    s.uniques = ['peeler', 'foxfire', 'jelly'];
    s.pets = ['pet-sprout', 'pet-heron'];
    s.pet = 'pet-sprout';
  }
  s.found = TRINKET_IDS.slice(0, 5 + region * 4);
  s.trinkets = Object.fromEntries(s.found.slice(0, 5).map((id, i) => [id, 1 + (i % 2)]));
  s.map = { field: Math.max(0, top - 2), x: 96, y: 104 };
  for (const id of Object.keys(s.tools) as (keyof State['tools'])[]) s.tools[id] = Math.max(0, tier - 1);
  BUILDINGS.slice(0, 3 + region * 2).forEach((b, i) => {
    s.buildings[b.id] = Math.max(2, 8 + region * 8 - i * 4);
    if (i % 2) s.feed[b.id] = false;
  });
  s.gold = 900 * 6 ** region;
  s.earned = s.gold * 8;
  s.lanterns = region * 6;
  for (const kind of MATERIAL_KINDS)
    for (let t = 0; t <= tier; t++)
      s.bank[materialId(kind, t)] = kind === 'meal' || kind === 'potion' ? 6 + t * 3 : 14 + ((t * 37 + kind.length * 11) % 60);
  s.patches.forEach((p, i) => Object.assign(p, { crop: Math.max(0, tier - (i % 3)), grown: [1.1, 0.3, 0.7, 0.55][i % 4] }));
  if (s.patches[4]) Object.assign(s.patches[4], { grown: 1.05, giant: true });
  s.pieces = region * 2;
  s.bottles = s.fairies = Math.min(2, region);
  s.quest = [13, 19, 25, 29, 32][region] as number;
  s.time = 30000 * (region + 1);
  s.bounty = { field: top, need: 30, have: 12 };
  Object.assign(s.counts, {
    kills: 3200,
    elites: 14,
    crafted: 41,
    gathered: 5200,
    harvested: 310,
    cooked: 412,
    brewed: 20,
    wisps: 33,
    bounties: 9,
    blocks: 80,
    cut: 12,
    weak: 14,
  });
  s.auto = Object.fromEntries(ABILITY_IDS.map((id) => [id, id !== 'shield'])) as State['auto'];
  g.changed();
  s.hp = g.derived.maxHp * 0.8;
  return s;
}
