/** Compares ways of fighting, field by field, with everything of the same tier: node tools/duel.ts [hours of fighting] */
import { KIND, type Kind } from '../src/game/content/items.ts';
import { materialId } from '../src/game/content/materials.ts';
import { LEVEL_XP } from '../src/game/content/skills.ts';
import { levelOf, levelOfField, tierOfField } from '../src/game/content/tiers.ts';
import { FIELDS } from '../src/game/content/world.ts';
import { Game } from '../src/game/game.ts';
import { newState } from '../src/game/state.ts';

const WAYS: Record<string, readonly Kind[]> = {
  knight: ['sword', 'shield', 'helm', 'plate'],
  ranger: ['sword', 'shield', 'hood', 'tunic'],
  mage: ['staff', 'hat', 'robe'],
  'mage in metal': ['staff', 'shield', 'helm', 'plate'],
};
const hours = Number(process.argv[2] ?? 0.5);
console.log('each: kills an hour, health lost an hour in full bars, runes used for a hundred kills');
for (const field of [0, 2, 4, 6, 8, 10, 12, 14]) {
  const tier = tierOfField(field);
  const cells = Object.entries(WAYS).map(([name, kinds]) => {
    const state = newState(7);
    for (const id of ['attack', 'defence', 'health', 'magic'] as const)
      state.xp[id] = LEVEL_XP[Math.max(levelOf(tier), levelOfField(field))] as number;
    [...kinds, 'gloves', 'boots', 'cloak'].forEach((kind, id) => {
      state.gear[KIND[kind as Kind].slot] = { id: id + 1, kind: kind as Kind, tier, rarity: 0, stats: {} };
    });
    state.kills.fill(999, 0, field);
    state.bosses.fill(1, 0, Math.floor(field / 3));
    const rune = materialId('rune', tier);
    state.bank = { [rune]: 1e6 };
    for (const id in state.auto) state.auto[id as 'quick'] = false;
    const g = new Game(state);
    let [kills, lost] = [0, 0];
    g.on((e) => {
      if (e.type === 'slain') kills++;
      if (e.type === 'hurt') lost += e.amount / g.derived.maxHp;
    });
    if (!g.setTask({ kind: 'field', field }) && field) throw new Error(`Field ${field} is closed`);
    while (state.time < hours * 3600) {
      state.hp = g.derived.maxHp;
      g.tick();
    }
    const used = (1e6 - (state.bank[rune] as number)) / kills;
    return `${name} ${Math.round(kills / hours)} / ${(lost / hours).toFixed(1)}${name.startsWith('mage') ? ` / ${(used * 100).toFixed(0)}` : ''}`;
  });
  console.log(`${(FIELDS[field]?.name ?? '').padEnd(18)} ${cells.map((c) => c.padEnd(26)).join('')}`);
}
