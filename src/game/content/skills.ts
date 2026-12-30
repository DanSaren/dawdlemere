export const SKILL_IDS = ['attack', 'defence', 'health', 'magic', 'wood', 'mine', 'fish', 'farm', 'smith', 'cook', 'brew', 'hunt'] as const;
export type SkillId = (typeof SKILL_IDS)[number];

export interface Skill {
  readonly name: string;
  readonly icon: string;
  /** What each level does, in one line. */
  readonly gives: string;
  /** How it is trained. */
  readonly how: string;
}

export const SKILLS: Readonly<Record<SkillId, Skill>> = {
  attack: {
    name: 'Attack',
    icon: 'skill-sword',
    gives: '+2% damage a level, and better weapons',
    how: 'Fight with a bold or even stance.',
  },
  defence: {
    name: 'Defence',
    icon: 'skill-guard',
    gives: '+2% guard a level, and heavier armour',
    how: 'Fight with a wary or even stance.',
  },
  health: { name: 'Health', icon: 'skill-vigor', gives: 'A new heart every 8 levels', how: 'Every fight trains it a little.' },
  magic: {
    name: 'Magic',
    icon: 'skill-magic',
    gives: '+2% spell damage a level, better staves and robes, enchantments',
    how: 'Cast spells with a staff, draw runes from standing stones, or enchant gear.',
  },
  wood: { name: 'Woodcutting', icon: 'skill-wood', gives: 'New trees, faster felling', how: 'Fell trees.' },
  mine: { name: 'Mining', icon: 'skill-mine', gives: 'New ores, faster mining', how: 'Break rocks.' },
  fish: { name: 'Fishing', icon: 'skill-fish', gives: 'New fish, faster bites', how: 'Be patient near water.' },
  farm: {
    name: 'Farming',
    icon: 'skill-farm',
    gives: 'New crops, which feed the village and fill the flasks',
    how: 'Plant, tend and harvest. Crops grow while the hero is elsewhere.',
  },
  smith: { name: 'Smithing', icon: 'skill-smith', gives: 'New metals, better tools and finer work', how: 'Smelt bars and forge gear.' },
  cook: { name: 'Cooking', icon: 'skill-cook', gives: 'Better meals, fewer burnt ones', how: 'Cook what you catch.' },
  brew: {
    name: 'Alchemy',
    icon: 'skill-brew',
    gives: 'Stronger potions, and more of them at once',
    how: 'Brew crops and runes into potions.',
  },
  hunt: {
    name: 'Hunting',
    icon: 'skill-hunt',
    gives: 'Elites turn up more often, and hurt more when hit',
    how: 'Finish bounties and bring down elites.',
  },
};

export const MAX_LEVEL = 99;

/** Experience needed for each level: about half a minute of fitting work at first, over an hour at the end. */
export const LEVEL_XP: readonly number[] = (() => {
  const table = [0, 0];
  let total = 0;
  for (let level = 1; level < MAX_LEVEL; level++) {
    total += Math.floor(55 * level ** 0.6 * 2 ** (level / 8.8));
    table.push(total);
  }
  return table;
})();

export function levelAt(xp: number): number {
  let [low, high] = [1, MAX_LEVEL];
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (xp >= (LEVEL_XP[middle] as number)) low = middle;
    else high = middle - 1;
  }
  return low;
}
