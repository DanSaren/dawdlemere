import { chance } from '../../core/rng.ts';
import { materialId, workXp } from '../content/materials.ts';
import { levelOf, regionOfTier } from '../content/tiers.ts';
import { BUILDINGS, GIANT, growTime, HAND_PICKED, HARVEST, SUPPLY_TIME, seedPrice } from '../content/village.ts';
import type { Game } from '../game.ts';
import type { Patch } from '../state.ts';
import { earn, practise, store, take } from './growth.ts';

/** How long a ripe crop waits for a friendly hand before it is brought in without one. */
const PATIENCE = 0.5;
/** Growth a patch gets out of one round of tending, in seconds. */
const TENDED = 14;
/** What a harvest fetches on a market morning, in bags of its own seed. */
const MARKET = 10;

export function plantRefusal(g: Game, tier: number): string | null {
  if (g.derived.levels.farm < levelOf(tier)) return `Needs Farming ${levelOf(tier)}`;
  return g.regionOpen(regionOfTier(tier)) ? null : 'Its seeds are sold further along the road';
}

/** Sows a patch. Whatever grew there is dug under. */
export function plant(g: Game, at: number, tier: number): boolean {
  const patch = g.state.patches[at];
  if (!patch || at >= g.derived.patches || plantRefusal(g, tier) || g.state.gold < seedPrice(tier)) return false;
  g.state.gold -= seedPrice(tier);
  Object.assign(patch, { crop: tier, grown: 0, giant: false });
  return true;
}
export function clearPatch(g: Game, at: number): void {
  Object.assign(g.state.patches[at] as Patch, { crop: -1, grown: 0, giant: false });
}

/** Brings in a ripe patch and sows it again. By hand it is worth more, and only by hand can it be a giant. */
export function harvest(g: Game, at: number, byHand: boolean): boolean {
  const { state, derived } = g;
  const patch = state.patches[at];
  if (!patch || patch.crop < 0 || patch.grown < 1) return false;
  const tier = patch.crop;
  const giant = byHand && patch.giant === true;
  let count = HARVEST + (derived.talents.has('greenhand') ? 1 : 0) + (chance(state, derived.double) ? 1 : 0);
  if (byHand) count += HAND_PICKED;
  if (giant) count += GIANT.crops;
  store(g, materialId('crop', tier), count);
  state.counts.harvested += count;
  practise(g, 'farm', workXp(tier) * (growTime(tier) / 30) * (giant ? 3 : byHand ? 1.25 : 1), tier);
  const seeds = derived.talents.has('seedbag') ? 0 : seedPrice(tier);
  if (derived.talents.has('market')) earn(g, seedPrice(tier) * MARKET);
  if (state.gold >= seeds) {
    state.gold -= seeds;
    Object.assign(patch, { grown: 0, giant: false });
  } else clearPatch(g, at);
  g.emit({ type: 'harvest', tier, count, giant, byHand });
  return true;
}

function growBy(g: Game, patch: Patch, seconds: number): void {
  const before = patch.grown;
  patch.grown += (seconds * g.derived.growth) / growTime(patch.crop);
  if (before < 1 && patch.grown >= 1 && chance(g.state, GIANT.odds * (g.derived.talents.has('ribbon') ? 2 : 1))) patch.giant = true;
}

/** Crops grow while the hero is elsewhere, and stores empty into the houses that ask for them. */
export function farmTick(g: Game, dt: number): void {
  const { state, derived } = g;
  for (let i = 0; i < derived.patches; i++) {
    const patch = state.patches[i] as Patch;
    if (patch.crop < 0) continue;
    growBy(g, patch, dt);
    // A scarecrow picks as well as anybody, but leaves the giants to be admired.
    if (patch.grown >= 1 && !patch.giant && derived.talents.has('scarecrow')) harvest(g, i, true);
    else if (patch.grown >= 1 + PATIENCE) harvest(g, i, false);
  }
  BUILDINGS.forEach((b, i) => {
    if (!state.buildings[b.id]) return;
    const left = state.supply[b.id] ?? 0;
    if (left > dt) {
      state.supply[b.id] = left - dt;
      return;
    }
    const fed = state.feed[b.id] !== false && take(g, materialId('crop', i), 1);
    if (!fed && left <= 0) return;
    state.supply[b.id] = fed ? left + SUPPLY_TIME * (derived.talents.has('larder') ? 2 : 1) : 0;
    if (fed !== left > 0) g.changed();
  });
}

/** The hero lends a hand: everything in the ground gets ahead. */
export function tend(g: Game): void {
  for (let i = 0; i < g.derived.patches; i++) {
    const patch = g.state.patches[i] as Patch;
    if (patch.crop >= 0 && patch.grown < 1) growBy(g, patch, TENDED);
  }
}
/** Rain, called by a song. */
export function water(g: Game, share: number): void {
  for (let i = 0; i < g.derived.patches; i++) {
    const patch = g.state.patches[i] as Patch;
    if (patch.crop >= 0) growBy(g, patch, (share * growTime(patch.crop)) / g.derived.growth);
  }
}
