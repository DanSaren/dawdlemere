import type { Stats } from './items.ts';
import type { SkillId } from './skills.ts';

/**
 * What a skill teaches along the way, besides new things to work on. A plain
 * bonus to a figure is data only (`gives`); anything cleverer is one line
 * where it takes effect. Nothing here may ever be moved to a higher level:
 * somebody has it already.
 */
export interface Talent {
  readonly skill: SkillId;
  readonly level: number;
  readonly name: string;
  readonly text: string;
  readonly icon: string;
  readonly gives?: Partial<Stats>;
}
const talents = {
  // ---- Attack
  opener: { skill: 'attack', level: 20, name: 'First Word', text: 'The first blow of every fight is a lucky one', icon: 'knack-opener' },
  follow: {
    skill: 'attack',
    level: 30,
    name: 'Follow Through',
    text: 'What is left of a last blow lands on the next foe',
    icon: 'skill-slash',
  },
  flurry: { skill: 'attack', level: 55, name: 'Loose Wrist', text: 'Blows land 10% faster', icon: 'ench-haste' },
  encore: {
    skill: 'attack',
    level: 68,
    name: 'Encore',
    text: 'An ability that finishes somebody off is ready again in half the time',
    icon: 'bell',
  },
  unsteady: {
    skill: 'attack',
    level: 84,
    name: 'Off Balance',
    text: 'Every lucky blow puts off the next one coming your way',
    icon: 'knack-dizzy',
  },
  lastword: {
    skill: 'attack',
    level: 99,
    name: 'Last Word',
    text: 'Whoever is down to a tenth of their health stays down. Guardians hold out a little longer',
    icon: 'knack-lastword',
  },

  // ---- Defence
  watchful: {
    skill: 'defence',
    level: 10,
    name: 'Watchful',
    text: 'Raises the shield against heavy blows, more often than not',
    icon: 'knack-watchful',
  },
  braced: {
    skill: 'defence',
    level: 20,
    name: 'Feet Apart',
    text: 'The first blow of every fight that reaches you hurts a third less',
    icon: 'boots-4',
  },
  parry: { skill: 'defence', level: 30, name: 'Parry', text: 'One blow in eight is turned aside', icon: 'knack-parry' },
  gather: {
    skill: 'defence',
    level: 40,
    name: 'Catch Your Breath',
    text: 'Every blow you stop gives back a little health',
    icon: 'skill-vigor',
  },
  riposte: { skill: 'defence', level: 58, name: 'Riposte', text: 'Whoever is blocked is hit back', icon: 'ench-thorn' },
  steady: { skill: 'defence', level: 70, name: 'Steady Arm', text: 'One blow in five is turned aside', icon: 'shield-8' },
  unmoved: { skill: 'defence', level: 84, name: 'Seen Worse', text: 'Elites and guardians hurt a quarter less', icon: 'plate-9' },
  nottoday: {
    skill: 'defence',
    level: 99,
    name: 'Not Today',
    text: 'Once in every fight, the blow that should have floored you does not',
    icon: 'knack-nottoday',
  },

  // ---- Health
  walkitoff: { skill: 'health', level: 12, name: 'Walk It Off', text: 'Between fights, health comes back twice as fast', icon: 'boots-2' },
  tough: { skill: 'health', level: 25, name: 'Up Again', text: 'Back on your feet in half the time', icon: 'trinket-candle' },
  bighearted: {
    skill: 'health',
    level: 36,
    name: 'Big-Hearted',
    text: 'Foes leave hearts behind twice as often, and each fills two of yours',
    icon: 'skill-vigor',
  },
  onemore: { skill: 'health', level: 48, name: 'Room for One More', text: 'One more heart', icon: 'piece' },
  wherewasi: {
    skill: 'health',
    level: 60,
    name: 'Where Was I',
    text: 'Once in every dungeon, a fall costs you nothing: you go on where you fell',
    icon: 'key',
  },
  beans: {
    skill: 'health',
    level: 72,
    name: 'Full of Beans',
    text: 'Above three quarters of your health, you hit 10% harder',
    icon: 'crop-6',
  },
  fairyfriend: {
    skill: 'health',
    level: 86,
    name: 'Friends in Small Places',
    text: 'One fairy in two stays with you after helping',
    icon: 'bottle',
  },
  threehearts: { skill: 'health', level: 99, name: 'Heart of the Mere', text: 'Three more hearts', icon: 'knack-hearts' },

  // ---- Magic
  stones: { skill: 'magic', level: 28, name: 'The Stones Sing Along', text: 'One rune in six comes with another', icon: 'rune-5' },
  thrift: { skill: 'magic', level: 36, name: 'Light Fingers', text: 'One spell in four takes nothing out of the rune', icon: 'satchel' },
  dregs: { skill: 'magic', level: 55, name: 'Down to the Dregs', text: 'The last spell in every rune hits twice as hard', icon: 'rune-8' },
  thread: { skill: 'magic', level: 68, name: 'Loose Threads', text: 'Enchanting takes half as many runes', icon: 'trinket-spool' },
  weather: {
    skill: 'magic',
    level: 84,
    name: 'Heavy Weather',
    text: 'Whatever a spell does besides hurting, it does twice as often or twice as well',
    icon: 'cast-5',
  },
  second: { skill: 'magic', level: 99, name: 'Second Thoughts', text: 'One spell in five casts itself again', icon: 'trinket-mirror' },

  // ---- Woodcutting
  nest: {
    skill: 'wood',
    level: 12,
    name: 'Nest Egg',
    text: 'Now and then a nest comes down, with something shiny in it',
    icon: 'knack-nest',
  },
  splitter: { skill: 'wood', level: 20, name: 'Clean Split', text: 'One log in six comes with another', icon: 'prop-chopblock' },
  shavings: { skill: 'wood', level: 30, name: 'Shavings', text: 'One bar in four is smelted without a log', icon: 'knack-shavings' },
  planks: { skill: 'wood', level: 40, name: 'Straight Planks', text: 'Building takes a fifth fewer logs', icon: 'knack-planks' },
  arms: {
    skill: 'wood',
    level: 50,
    name: 'Lumber Arms',
    text: 'All that swinging: 8% more damage',
    icon: 'gloves-4',
    gives: { might: 0.08 },
  },
  oldgrowth: { skill: 'wood', level: 65, name: 'Old Growth', text: 'One tree in fifty comes down whole: ten logs more', icon: 'log-7' },
  shortcut: {
    skill: 'wood',
    level: 85,
    name: 'Through the Trees',
    text: 'It takes a third less time to get from one foe to the next',
    icon: 'trinket-compass',
  },
  twotrees: { skill: 'wood', level: 99, name: 'On First-Name Terms', text: 'Every tree gives one more', icon: 'log-10' },

  // ---- Mining
  glitter: { skill: 'mine', level: 12, name: 'Something Glitters', text: 'Now and then there is gold in the rock', icon: 'coin' },
  prospector: { skill: 'mine', level: 20, name: 'Good Eye', text: 'One lump in six comes with another', icon: 'ore-2' },
  geode: { skill: 'mine', level: 30, name: 'Hollow Stones', text: 'Now and then a stone is full of runes', icon: 'curio-cobble' },
  clean: { skill: 'mine', level: 40, name: 'Clean Ore', text: 'One bar in five needs only one lump of ore', icon: 'ore-6' },
  hardhat: {
    skill: 'mine',
    level: 50,
    name: 'Hard Head',
    text: 'All those low ceilings: 8% more health',
    icon: 'helm-3',
    gives: { hearty: 0.08 },
  },
  vein: {
    skill: 'mine',
    level: 65,
    name: 'The Vein',
    text: 'Now and then you strike one, and everything goes twice as fast for half a minute',
    icon: 'gem',
  },
  pure: { skill: 'mine', level: 85, name: 'Too Good to Melt', text: 'One lump in ten comes with a finished bar', icon: 'bar-8' },
  deepest: { skill: 'mine', level: 99, name: 'Heart of the Hill', text: 'Every rock gives one more', icon: 'ore-10' },

  // ---- Fishing
  patience: {
    skill: 'fish',
    level: 12,
    name: 'Sitting Still',
    text: 'Each catch makes the next one quicker, up to a quarter, until you do something else',
    icon: 'trinket-watch',
  },
  netter: { skill: 'fish', level: 20, name: 'Two on a Hook', text: 'One catch in six comes with another', icon: 'fish-2' },
  post: {
    skill: 'fish',
    level: 30,
    name: 'Bottle Post',
    text: 'Now and then a bottle comes up, with a treasure map inside',
    icon: 'trinket-letter',
  },
  shorelunch: {
    skill: 'fish',
    level: 40,
    name: 'Shore Lunch',
    text: 'One catch in eight comes with a meal, done on the spot',
    icon: 'held-pan',
  },
  quiet: { skill: 'fish', level: 50, name: 'Quiet Luck', text: 'It rubs off: 15% more luck', icon: 'ench-luck', gives: { luck: 0.15 } },
  company: { skill: 'fish', level: 65, name: 'Good Company', text: 'Wisps come twice as often while you fish', icon: 'wisp' },
  sunken: { skill: 'fish', level: 85, name: 'Not a Fish', text: 'Once in a long while the hook brings up a chest', icon: 'knack-chest' },
  shoal: { skill: 'fish', level: 99, name: 'The Mere Knows You', text: 'Every catch comes with one more', icon: 'fish-10' },

  // ---- Farming
  early: { skill: 'farm', level: 10, name: 'Up With the Hens', text: 'Crops grow 15% faster', icon: 'hen' },
  greenhand: { skill: 'farm', level: 20, name: 'Green Hands', text: 'Every harvest brings one more', icon: 'crop-2' },
  seedbag: { skill: 'farm', level: 30, name: 'Own Seed', text: 'Crops that come back by themselves cost nothing', icon: 'sack' },
  ribbon: { skill: 'farm', level: 40, name: 'Blue Ribbon', text: 'Giants turn up twice as often', icon: 'crop-5' },
  larder: {
    skill: 'farm',
    level: 50,
    name: 'Full Larder',
    text: 'A crop keeps its building supplied for twice as long',
    icon: 'prop-barrel',
  },
  scarecrow: {
    skill: 'farm',
    level: 65,
    name: 'A Scarecrow With Ambitions',
    text: 'Ripe crops are picked at once, as if by hand. Giants wait for you',
    icon: 'knack-scarecrow',
  },
  market: { skill: 'farm', level: 85, name: 'Market Morning', text: 'Every harvest brings in gold as well', icon: 'coin' },
  evergreen: { skill: 'farm', level: 99, name: 'Everything Grows', text: 'Crops grow twice as fast', icon: 'crop-10' },

  // ---- Smithing
  scraps: { skill: 'smith', level: 12, name: 'Waste Not', text: 'Salvaged gear gives half as much again', icon: 'cog' },
  bellows: { skill: 'smith', level: 20, name: 'Good Bellows', text: 'One bar in six comes with another', icon: 'bar-2' },
  toolmaker: { skill: 'smith', level: 30, name: 'Own Tools', text: 'Tools take half the bars and logs', icon: 'tools' },
  masterwork: { skill: 'smith', level: 40, name: 'Masterwork', text: 'Epic work is twice as likely', icon: 'crown' },
  fitted: {
    skill: 'smith',
    level: 50,
    name: 'Made to Measure',
    text: 'It sits better when you know how it was made: 8% more guard',
    icon: 'plate-4',
    gives: { ward: 0.08 },
  },
  measure: {
    skill: 'smith',
    level: 65,
    name: 'Measure Twice',
    text: 'One piece in four takes nothing out of the stores',
    icon: 'knack-measure',
  },
  mark: { skill: 'smith', level: 75, name: 'Maker’s Mark', text: 'Nothing common leaves your forge any more', icon: 'knack-mark' },
  woven: { skill: 'smith', level: 90, name: 'Still Glowing', text: 'One piece in three comes off the anvil enchanted', icon: 'ench-flame' },
  opus: { skill: 'smith', level: 99, name: 'Life’s Work', text: 'Half of what you forge is epic', icon: 'sword-10' },

  // ---- Cooking
  salt: { skill: 'cook', level: 10, name: 'A Pinch of Salt', text: 'Meals heal 15% more', icon: 'knack-salt' },
  watched: { skill: 'cook', level: 20, name: 'A Watched Pot', text: 'Half as much gets burnt', icon: 'pot' },
  leftovers: { skill: 'cook', level: 30, name: 'Leftovers', text: 'One pot in five makes two meals', icon: 'meal-3' },
  wellfed: { skill: 'cook', level: 40, name: 'Well Fed', text: 'After a meal you hit 10% harder for two minutes', icon: 'meal-5' },
  twopans: { skill: 'cook', level: 50, name: 'Two Pans', text: 'Cooking goes half as fast again', icon: 'held-pan' },
  sandwich: { skill: 'cook', level: 65, name: 'Eaten Standing Up', text: 'A meal goes down in half the time', icon: 'meal-1' },
  bigtable: { skill: 'cook', level: 80, name: 'Room at the Table', text: 'Festivals take half as many meals', icon: 'lanternfloat' },
  ladle: { skill: 'cook', level: 99, name: 'The Bottomless Ladle', text: 'Every pot makes one more meal', icon: 'held-ladle' },

  // ---- Alchemy
  sips: { skill: 'brew', level: 12, name: 'Small Sips', text: 'Potions last a third longer', icon: 'trinket-teacup' },
  secondflask: { skill: 'brew', level: 25, name: 'Strong Stomach', text: 'Two potions at once', icon: 'potion-2' },
  batch: { skill: 'brew', level: 36, name: 'A Bigger Kettle', text: 'One brew in five makes two', icon: 'curio-kettlebat' },
  hint: { skill: 'brew', level: 48, name: 'Just a Hint', text: 'One brew in three needs no rune', icon: 'rune-3' },
  thirdflask: { skill: 'brew', level: 60, name: 'Stronger Stomach', text: 'Three potions at once', icon: 'potion-6' },
  strong: { skill: 'brew', level: 72, name: 'Proper Strength', text: 'Potions do a quarter more', icon: 'ench-vital' },
  fourthflask: { skill: 'brew', level: 85, name: 'Cast-Iron Stomach', text: 'Four potions at once', icon: 'potion-9' },
  refill: {
    skill: 'brew',
    level: 99,
    name: 'Never Quite Empty',
    text: 'Potions are not used up any more, as long as there is one of the kind',
    icon: 'potion-10',
  },

  // ---- Hunting
  fairswap: { skill: 'hunt', level: 8, name: 'On Good Terms', text: 'Asking for another bounty costs nothing', icon: 'scroll' },
  tracker: { skill: 'hunt', level: 15, name: 'Tracker', text: 'Elites carry maps twice as often', icon: 'map' },
  neighbours: {
    skill: 'hunt',
    level: 24,
    name: 'Know Your Neighbours',
    text: '3% more damage for every star you have on a creature’s keepsake',
    icon: 'book',
  },
  skinner: { skill: 'hunt', level: 32, name: 'Both Sides of It', text: 'Every hide comes with another', icon: 'hide-4' },
  trophy: { skill: 'hunt', level: 40, name: 'Trophy Room', text: 'Elites carry two pieces of gear', icon: 'pack' },
  wellknown: { skill: 'hunt', level: 50, name: 'Well Known', text: 'Bounties pay twice, in gold and in goods', icon: 'coin' },
  biggame: { skill: 'hunt', level: 60, name: 'Big Game', text: 'Elites turn up half as often again', icon: 'paw' },
  keepsakes: { skill: 'hunt', level: 72, name: 'Keepsakes', text: 'Creatures leave their keepsakes twice as often', icon: 'curio-capling' },
  cousin: { skill: 'hunt', level: 85, name: 'Calling Card', text: 'One elite in four brings a friend', icon: 'xmark' },
  legends: { skill: 'hunt', level: 99, name: 'What They Tell of You', text: 'Legendary finds turn up twice as often', icon: 'star' },
} as const satisfies Record<string, Talent>;
export type TalentId = keyof typeof talents;
export const TALENTS: Readonly<Record<TalentId, Talent>> = talents;
export const TALENT_IDS = Object.keys(talents) as TalentId[];
