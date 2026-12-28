export interface Pet {
  readonly name: string;
  readonly from: string;
  readonly odds: number;
  readonly text: string;
}
/** They choose you. One in a few hundred, or a few thousand. */
export const PETS: Readonly<Record<string, Pet>> = {
  'pet-sprout': { name: 'Prince Swede', from: 'King Rutabaga', odds: 120, text: 'Next in line. Not in a hurry.' },
  'pet-spinner': { name: 'Bobbin', from: 'Nan Longlegs', odds: 120, text: 'Her grandson. He knits very small things.' },
  'pet-kettle': { name: 'Simmer', from: 'The Boilerback', odds: 120, text: 'Whistles when happy.' },
  'pet-lantern': { name: 'Glim', from: 'Old Lampjaw', odds: 120, text: 'Swims in air. Nobody has told him.' },
  'pet-owlet': { name: 'Shh', from: 'The Hush', odds: 120, text: 'Makes no sound, but makes it at you.' },
  'pet-beaver': { name: 'Nibs', from: 'Woodcutting', odds: 6000, text: 'Critical of your technique.' },
  'pet-pebble': { name: 'Gravel', from: 'Mining', odds: 6000, text: 'A very good rock.' },
  'pet-heron': { name: 'Ms. Reed', from: 'Fishing', odds: 6000, text: 'Is only here for the fish.' },
};
export const BOSS_PETS = ['pet-sprout', 'pet-spinner', 'pet-kettle', 'pet-lantern', 'pet-owlet'] as const;
export const SKILL_PETS: Readonly<Record<string, string>> = { wood: 'pet-beaver', mine: 'pet-pebble', fish: 'pet-heron' };
