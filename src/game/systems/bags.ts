import { BAG_IDS, BAGS } from '../content/bags.ts';
import type { Game } from '../game.ts';

/** Hands over every bag that has been earned by now. */
export function packed(g: Game): void {
  const { state } = g;
  if (state.bags.length === BAG_IDS.length) return;
  for (const id of BAG_IDS) {
    if (state.bags.includes(id)) continue;
    const [have, need] = BAGS[id].progress(state);
    if (have < need) continue;
    state.bags.push(id);
    g.emit({ type: 'bag', id });
  }
}
