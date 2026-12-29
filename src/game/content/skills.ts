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

/** What a skill teaches along the way, besides new things to work on. */
export const TALENT_IDS = [
  'spin',
  'opener',
  'flurry',
  'watchful',
  'parry',
  'riposte',
  'tough',
  'ember',
  'mend',
  'starfall',
  'splitter',
  'prospector',
  'netter',
  'greenhand',
  'masterwork',
  'leftovers',
  'secondflask',
  'thirdflask',
  'tracker',
  'trophy',
] as const;
export type TalentId = (typeof TALENT_IDS)[number];
export interface Talent {
  readonly skill: SkillId;
  readonly level: number;
  readonly name: string;
  readonly text: string;
}
export const TALENTS: Readonly<Record<TalentId, Talent>> = {
  spin: { skill: 'attack', level: 5, name: 'Spin Cut', text: 'A new ability' },
  opener: { skill: 'attack', level: 20, name: 'First Word', text: 'The first blow of every fight is a lucky one' },
  flurry: { skill: 'attack', level: 55, name: 'Loose Wrist', text: 'Blows land 10% faster' },
  watchful: { skill: 'defence', level: 10, name: 'Watchful', text: 'Raises the shield against heavy blows, more often than not' },
  parry: { skill: 'defence', level: 30, name: 'Parry', text: 'One blow in eight is turned aside' },
  riposte: { skill: 'defence', level: 58, name: 'Riposte', text: 'Whoever is blocked is hit back' },
  tough: { skill: 'health', level: 25, name: 'Up Again', text: 'Back on your feet in half the time' },
  ember: { skill: 'magic', level: 5, name: 'Ember', text: 'A new spell' },
  mend: { skill: 'magic', level: 20, name: 'Mend', text: 'A new spell' },
  starfall: { skill: 'magic', level: 45, name: 'Starfall', text: 'A new spell' },
  splitter: { skill: 'wood', level: 20, name: 'Clean Split', text: 'One log in six comes with another' },
  prospector: { skill: 'mine', level: 20, name: 'Good Eye', text: 'One lump in six comes with another' },
  netter: { skill: 'fish', level: 20, name: 'Two on a Hook', text: 'One catch in six comes with another' },
  greenhand: { skill: 'farm', level: 20, name: 'Green Hands', text: 'Every harvest brings one more' },
  masterwork: { skill: 'smith', level: 40, name: 'Masterwork', text: 'Epic work is twice as likely' },
  leftovers: { skill: 'cook', level: 30, name: 'Leftovers', text: 'One pot in five makes two meals' },
  secondflask: { skill: 'brew', level: 25, name: 'Strong Stomach', text: 'Two potions at once' },
  thirdflask: { skill: 'brew', level: 60, name: 'Stronger Stomach', text: 'Three potions at once' },
  tracker: { skill: 'hunt', level: 15, name: 'Tracker', text: 'Elites carry maps twice as often' },
  trophy: { skill: 'hunt', level: 40, name: 'Trophy Room', text: 'Elites carry two pieces of gear' },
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
