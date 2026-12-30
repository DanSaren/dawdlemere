import { ARMS, ART_LEVEL, ARTS, abilityOf } from '../game/content/abilities.ts';
import { KIND } from '../game/content/items.ts';
import type { SkillId } from '../game/content/skills.ts';
import { TALENT_IDS, TALENTS } from '../game/content/talents.ts';
import type { SpriteName } from '../scene/atlas.ts';
import { sprite } from '../scene/look.ts';

/** Something a skill teaches on the way up, whichever part of the rules it comes from. */
export interface Milestone {
  readonly level: number;
  readonly name: string;
  readonly text: string;
  readonly icon: SpriteName;
}
const BLADES = ARMS.filter((arm) => arm !== 'staff');
const KINDS_OF_ART = { shield: '', quick: 'A quick art', strong: 'A strong art', breath: '', finale: 'A finale' } as const;

function artsOf(id: SkillId): Milestone[] {
  if (id !== 'attack' && id !== 'magic') return [];
  return ARTS.slice(1).map((art) => {
    const own = abilityOf(art, id === 'magic' ? 'staff' : 'sword');
    const face = { level: ART_LEVEL[art], icon: sprite(own.icon) };
    if (id === 'magic') return { ...face, name: own.name, text: `With a staff in hand. ${own.text}` };
    if (art === 'breath') return { ...face, name: own.name, text: `With any weapon. ${own.text}` };
    return {
      ...face,
      name: `${KINDS_OF_ART[art]} for every weapon`,
      text: BLADES.map((arm) => `${abilityOf(art, arm).name} (${KIND[arm].name.toLowerCase()})`).join(', '),
    };
  });
}
const all = new Map<SkillId, readonly Milestone[]>();
/** All of them in the order in which they are learned. */
export function milestones(id: SkillId): readonly Milestone[] {
  let list = all.get(id);
  if (!list) {
    const talents = TALENT_IDS.map((t) => TALENTS[t]).filter((t) => t.skill === id);
    list = [...artsOf(id), ...talents.map((t) => ({ ...t, icon: sprite(t.icon) }))].sort((a, b) => a.level - b.level);
    all.set(id, list);
  }
  return list;
}
