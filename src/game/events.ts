import type { AbilityId, TreasureId } from './content/abilities.ts';
import type { BagId } from './content/bags.ts';
import type { EnchantId } from './content/enchants.ts';
import type { Item } from './content/items.ts';
import type { ToolId } from './content/materials.ts';
import type { DeedId, SongId } from './content/secrets.ts';
import type { SkillId } from './content/skills.ts';
import type { TalentId } from './content/talents.ts';

/** Everything the game tells the outside world. Pictures, sounds and the message log all live off these. */
export type GameEvent =
  | { type: 'swing' }
  /** A spell leaves the staff; -1 is a spark. */
  | { type: 'cast'; spell: number }
  /** The runes for a spell are gone, and the next best has to do. */
  | { type: 'spent'; spell: number; next: number }
  | { type: 'hit'; amount: number; lucky: boolean; by: 'blow' | 'click' | 'burn' | 'thorns' | 'storm' | AbilityId }
  | { type: 'hurt'; amount: number; heavy: boolean }
  | { type: 'heal'; amount: number; by: 'meal' | 'heart' | 'fairy' | 'spell' }
  | { type: 'ability'; id: AbilityId; byHand: boolean }
  | { type: 'weak'; id: AbilityId }
  | { type: 'blocked'; heavy: boolean }
  | { type: 'windup' }
  | { type: 'met'; boss: boolean; elite: boolean; field: number }
  | { type: 'slain'; field: number; boss: boolean; elite: boolean; gold: number }
  | { type: 'shrugged' }
  | { type: 'down'; elite: boolean }
  | { type: 'item'; item: Item; from: 'foe' | 'chest' | 'forge' | 'secret' | 'bounty' | 'map'; melted: boolean }
  | { type: 'made'; id: string; count: number; skill: SkillId }
  | { type: 'burnt'; id: string }
  | { type: 'work' }
  | { type: 'stale'; skill: SkillId; tier: number }
  | { type: 'level'; skill: SkillId; level: number }
  /** Something learned along the way has just paid off, in gold if there is any. */
  | { type: 'boon'; id: TalentId; gold: number }
  | { type: 'bag'; id: BagId }
  | { type: 'opened'; field: number }
  | { type: 'key'; region: number }
  | { type: 'region'; region: number }
  | { type: 'treasure'; id: TreasureId }
  | { type: 'chest'; region: number }
  | { type: 'curio'; field: number; stars: number; more: boolean }
  | { type: 'trinket'; id: string; first: boolean }
  | { type: 'pet'; id: string }
  | { type: 'spot'; room: string; gives: string }
  | { type: 'song'; id: SongId; learnt: boolean }
  | { type: 'deed'; id: DeedId }
  | { type: 'map'; field: number }
  | { type: 'dug'; field: number }
  | { type: 'heartpiece'; pieces: number }
  | { type: 'wisp'; shown: boolean }
  | { type: 'caught'; gift: 'purse' | 'hurry' | 'fortune' | 'bounty' | 'fairy'; gold: number }
  | { type: 'cut'; gold: number }
  | { type: 'bounty'; field: number; gold: number }
  | { type: 'quest'; at: number }
  | { type: 'harvest'; tier: number; count: number; giant: boolean; byHand: boolean }
  | { type: 'built'; id: string; level: number }
  | { type: 'tool'; id: ToolId; tier: number }
  | { type: 'enchanted'; item: Item; id: EnchantId; rank: number }
  | { type: 'drunk'; tier: number }
  | { type: 'festival'; lanterns: number }
  | { type: 'dressed' }
  | { type: 'task' }
  | { type: 'ranout'; what: string };

export type Listener = (event: GameEvent) => void;
