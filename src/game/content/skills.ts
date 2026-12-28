export const SKILL_IDS = ['sword', 'guard', 'vigor', 'wood', 'mine', 'fish', 'smith', 'cook'] as const;
export type SkillId = (typeof SKILL_IDS)[number];

export interface Skill {
  readonly name: string;
  readonly icon: string;
  /** What each level does, in one line. */
  readonly gives: string;
}

export const SKILLS: Readonly<Record<SkillId, Skill>> = {
  sword: { name: 'Swordplay', icon: 'skill-sword', gives: '+2.5% damage a level' },
  guard: { name: 'Guard', icon: 'skill-guard', gives: '+2.5% guard a level' },
  vigor: { name: 'Vigor', icon: 'skill-vigor', gives: 'A new heart every 10 levels, faster healing' },
  wood: { name: 'Woodcutting', icon: 'skill-wood', gives: 'Faster felling, new trees' },
  mine: { name: 'Mining', icon: 'skill-mine', gives: 'Faster mining, new ores' },
  fish: { name: 'Fishing', icon: 'skill-fish', gives: 'Faster bites, new fish' },
  smith: { name: 'Smithing', icon: 'skill-smith', gives: 'New metals, better odds of fine work' },
  cook: { name: 'Cooking', icon: 'skill-cook', gives: 'New dishes, fewer burnt ones' },
};

export const MAX_LEVEL = 99;

/** Experience needed to reach each level. Every seven levels take twice as long as the seven before. */
export const LEVEL_XP: readonly number[] = (() => {
  const table = [0, 0];
  let total = 0;
  for (let level = 1; level < MAX_LEVEL; level++) {
    total += Math.floor((level + 160 * 2 ** (level / 7)) / 4);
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
