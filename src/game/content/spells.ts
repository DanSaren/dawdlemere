/**
 * What a staff can do: one spell for every kind of rune, and a rune is what it
 * is cast with. A staff knows the spells up to its own tier. All of them hit
 * harder than a blade; each of them does one small thing besides.
 */
export interface Spell {
  readonly name: string;
  readonly text: string;
  /** What it does besides hurting. */
  readonly does: 'slow' | 'burn' | 'push' | 'hold';
}

export const SPELLS: readonly Spell[] = [
  { name: 'Thistledown', text: 'Three seeds that know where they are going.', does: 'hold' },
  { name: 'Skipping Stone', text: 'A drop of the brook, thrown flat.', does: 'slow' },
  { name: 'Gloam Moths', text: 'They are drawn to whatever you point at.', does: 'hold' },
  { name: 'Rootgrasp', text: 'The ground has been waiting to be asked.', does: 'hold' },
  { name: 'Scald', text: 'Everything a kettle ever wanted to say.', does: 'burn' },
  { name: 'Cinderbolt', text: 'Round, bright and in a hurry.', does: 'burn' },
  { name: 'Undertow', text: 'A wave, a long way from any water.', does: 'push' },
  { name: 'Deeplight', text: 'What lives down there lights its own lamps.', does: 'slow' },
  { name: 'Icicle', text: 'Winter, sharpened at one end.', does: 'slow' },
  { name: 'Last Bell', text: 'You do not hear it. You notice that everything else has stopped.', does: 'push' },
];
/** Free, and always there when the runes have run out. */
export const SPARK = -1;
export const spellName = (tier: number): string => SPELLS[tier]?.name ?? 'Spark';
export const EFFECTS: Readonly<Record<Spell['does'], string>> = {
  slow: 'Slows the next blow',
  burn: 'Sets things alight',
  push: 'May wash the target back',
  hold: 'May hold the target fast',
};

/** Casts in one rune. */
export const CASTS = 10;
/** Seconds from the first spell until an ordinary foe has felt it, looked up, and run over. Slow ones take longer, quick ones do not. */
export const APPROACH = 1.6;
/** Seconds it takes to come back after having been washed away. */
export const WASHED = 0.9;
/** The strength of a spell cast with a staff that knows better ones, and of a spark. */
export const LESSER = { step: 0.87, least: 0.6, spark: 0.4 } as const;
export const spellStrength = (spell: number, staff: number): number =>
  spell === SPARK ? LESSER.spark : Math.max(LESSER.least, LESSER.step ** Math.max(0, staff - spell));
