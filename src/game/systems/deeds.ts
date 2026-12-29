import { SLOTS } from '../content/items.ts';
import type { DeedId } from '../content/secrets.ts';
import type { GameEvent } from '../events.ts';
import type { Game } from '../game.ts';

/** What the page can tell the rules about: small things done to the picture that have no other meaning. */
export type Gesture = 'hen' | 'pet' | 'coin' | 'rumour' | 'lawn' | 'code';

const count = (g: Game, mark: string, by = 1): number => {
  const n = (g.state.marks[mark] ?? 0) + by;
  g.state.marks[mark] = n;
  return n;
};

function done(g: Game, id: DeedId): void {
  if (g.state.deeds.includes(id)) return;
  g.state.deeds.push(id);
  g.changed();
  g.emit({ type: 'deed', id });
}

export function gesture(g: Game, what: Gesture): void {
  const { state } = g;
  if (what === 'hen' && count(g, 'hen') === 12) {
    // Everybody was warned.
    state.hp = 1;
    done(g, 'hens');
  }
  if (what === 'pet' && count(g, 'pet') >= 30) done(g, 'petting');
  if (what === 'coin' && state.gold >= 10) {
    state.gold -= 10;
    if (count(g, 'coin') >= 5) done(g, 'wishing');
  }
  if (what === 'rumour' && count(g, 'rumour') >= 12) done(g, 'gossip');
  if (what === 'lawn') done(g, 'lawn');
  if (what === 'code') done(g, 'code');
}

const DAWDLE = 1800;
/** Time in which nobody asks for anything. */
export function idle(g: Game, dt: number): void {
  if (g.state.deeds.includes('dawdle')) return;
  if (count(g, 'still', dt) >= DAWDLE) done(g, 'dawdle');
}

/** Looks at everything that happens, and remembers the odd bits. */
export function witness(g: Game, e: GameEvent): void {
  const { state } = g;
  const { gear, marks } = state;
  if (e.type === 'met') marks.held = 0;
  else if (e.type === 'blocked' && e.heavy) {
    if (count(g, 'held') >= 3) done(g, 'wall');
  } else if (e.type === 'slain') {
    if (!gear.feet && count(g, 'barefoot') >= 10) done(g, 'barefoot');
    if (e.elite && state.elites.filter((n) => n > 0).length >= 5) done(g, 'names');
    if (!e.boss) return;
    if (!gear.shield) done(g, 'openhand');
    if (gear.weapon?.unique === 'peeler' && e.field === 2) done(g, 'peeler');
    if (state.hp < 10) done(g, 'breath');
  } else if (e.type === 'burnt') {
    if (count(g, 'burnt') >= 25) done(g, 'charcoal');
  } else if (e.type === 'down') {
    if (state.counts.deaths >= 10) done(g, 'practice');
  } else if (e.type === 'harvest' && e.giant) done(g, 'giant');
  else if (e.type === 'dressed') {
    const worn = SLOTS.map((s) => gear[s]).filter((i) => i !== undefined);
    if (new Set(worn.map((i) => i.rarity)).size >= 4) done(g, 'motley');
    const armour = SLOTS.slice(0, 7).map((s) => gear[s]?.tier ?? -1);
    if (armour.every((t) => t >= 0 && t === armour[0])) done(g, 'matching');
  }
}
