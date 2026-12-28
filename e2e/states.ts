import { ABILITY_IDS, type AbilityId } from '../src/game/content/abilities.ts';
import { KIND, KINDS, type Rarity } from '../src/game/content/items.ts';
import { LEVEL_XP, SKILL_IDS } from '../src/game/content/skills.ts';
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
  SKILL_IDS.forEach((id, i) => {
    const at = Math.max(2, level - ((i * 5) % 11));
    s.xp[id] = (LEVEL_XP[at] as number) + ((LEVEL_XP[at + 1] as number) - (LEVEL_XP[at] as number)) * ((i * 0.37 + 0.2) % 1);
  });
  FIELDS.forEach((f, i) => {
    if (i > top) return;
    s.kills[i] = f.clear * 3 - i;
    s.curios[i] = [9, 3, 21, 1, 8, 4, 2, 9, 1, 3, 0, 2, 1, 0, 1][i] as number;
  });
  for (let r = 0; r < region; r++) {
    s.bosses[r] = 6 - r;
    s.treasures.push((REGIONS[r] as (typeof REGIONS)[number]).dungeon.treasure as AbilityId);
  }
  FIELDS.forEach((f, i) => {
    if (i < top && s.treasures.includes(f.secret.tool)) s.secrets.push(i);
  });
  for (const k of ['sword', 'shield', 'hood', 'tunic', 'boots', 'ring', 'amulet'] as const) s.gear[KIND[k].slot] = makeItem(g, k, top, 2);
  for (let i = 0; i < 11; i++)
    s.bag.push(makeItem(g, KINDS[(i * 4) % KINDS.length] as (typeof KINDS)[number], Math.max(1, top - (i % 3)), (i % 3) as Rarity));
  if (region) {
    s.bag.push(makeUnique(g, 'peeler'));
    s.uniques = ['peeler', 'foxfire'];
    s.pets = ['pet-sprout', 'pet-heron'];
    s.pet = 'pet-sprout';
  }
  s.fittings = { edge: region * 5 + 2, padding: region * 5 + 1, soles: region * 5, axe: region * 4, pick: region * 4 + 1, rod: region * 3 };
  BUILDINGS.slice(0, 4 + region * 2).forEach((b, i) => {
    s.buildings[b.id] = Math.max(3, 58 - i * 7);
    s.works[b.id] = Math.max(0, 3 - i);
  });
  s.gold = 4.7e4 * 40 ** region;
  s.earned = s.gold * 8;
  s.lanterns = region * 6;
  s.bank = { 'meal-1': 32, 'log-1': 220, 'ore-1': 64, 'bar-1': 48, 'fish-1': 20 };
  for (let t = 2; t <= region + 1; t++)
    Object.assign(s.bank, { [`meal-${t}`]: 41, [`log-${t}`]: 90, [`ore-${t}`]: 51, [`bar-${t}`]: 33, [`fish-${t}`]: 12 });
  s.pieces = region * 2;
  s.bottles = s.fairies = Math.min(2, region);
  s.quest = [11, 14, 18, 22, 24][region] as number;
  s.time = 30000 * (region + 1);
  s.bounty = { field: top, need: 30, have: 12 };
  Object.assign(s.counts, { kills: 3200, crafted: 41, gathered: 5200, cooked: 412, wisps: 33, bounties: 9, blocks: 80, cut: 12, weak: 14 });
  s.auto = Object.fromEntries(ABILITY_IDS.map((id) => [id, id !== 'shield'])) as State['auto'];
  g.changed();
  s.hp = g.derived.maxHp * 0.8;
  return s;
}
