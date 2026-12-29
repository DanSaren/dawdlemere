/**
 * Everything that is gathered, made or worn comes in ten tiers, two to a
 * region. A tier asks for a level, and teaches nothing any more to someone
 * who has long outgrown it: that is what keeps the road ahead interesting.
 */
export const TIERS = 10;
export const TIER_LEVEL = [1, 8, 16, 25, 34, 43, 52, 61, 70, 80] as const;

export const levelOf = (tier: number): number => TIER_LEVEL[tier] as number;
export const regionOfTier = (tier: number): number => Math.floor(tier / 2);
/** The tier of what lives and lies in a field: 0, 0, 1 in the first region, 2, 2, 3 in the second. */
export const tierOfField = (field: number): number => Math.floor(field / 3) * 2 + (field % 3 === 2 ? 1 : 0);
/** The level at which a field is an even match. */
export const levelOfField = (field: number): number => Math.round(1 + field * 5.6);

/** Levels past the requirement at which work still teaches everything, and at which it teaches nothing. */
const FRESH = 9;
const STALE = 24;
/** The share of experience that is left when a skill is `ahead` levels past what it works on. */
export const lesson = (ahead: number): number => Math.max(0, Math.min(1, (STALE - ahead) / (STALE - FRESH)));
/** How work of a tier looks to a skill at a level. The last tier never goes stale. */
export const lessonOf = (tier: number, level: number): number => (tier >= TIERS - 1 ? 1 : lesson(level - levelOf(tier)));
/** In a word and a colour, from most to least to learn. */
export const lessonStep = (share: number): 0 | 1 | 2 | 3 => (share >= 1 ? 0 : share > 0.5 ? 1 : share > 0 ? 2 : 3);
export const LESSONS = ['Teaches a lot', 'Teaches a little less', 'Teaches very little', 'Nothing left to learn'] as const;
